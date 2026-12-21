'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';
import { signatureBlockHtml } from '../lib/signatureBlock';
import { downloadExcel, downloadPdf, downloadWord, printDocument } from '../lib/uwezoDocument';

const currentFY = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const parse = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
const dateOnly = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '—';
const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

export default function SpasFormPanel() {
  const { user } = useAuth();
  const isHR = ['hr', 'admin'].includes(String(user?.role || '').toLowerCase());
  const [staff, setStaff] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [financialYear, setFinancialYear] = useState(currentFY());
  const [record, setRecord] = useState<any>(null);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [signoff, setSignoff] = useState<any>(null);
  const fy = `${financialYear}/${financialYear + 1}`;
  const groupText = String(record?.employee?.jobGroup || record?.employee?.grade || '');
  const groupLetter = groupText.match(/\b([A-Z])\b/i)?.[1]?.toUpperCase() || '';
  const formType = groupLetter >= 'J' ? 'Form PSC 37A' : 'Form PSC 37B';

  useEffect(() => {
    if (!isHR) return;
    let cancelled = false;
    void fetch('/api/hr/employees').then(response => response.json()).then(data => {
      const rows = Array.isArray(data) ? data : Array.isArray(data?.employees) ? data.employees : [];
      if (!cancelled) setStaff(rows);
    }).catch(() => { if (!cancelled) setStaff([]); });
    return () => { cancelled = true; };
  }, [isHR]);

  const generate = async () => {
    if (isHR && !selectedEmployee) { setError('Select an officer to generate the SPAS form.'); return; }
    setLoading(true); setError(''); setGenerated(false);
    try {
      const query = isHR ? `?employeeId=${encodeURIComponent(selectedEmployee)}` : '';
      const response = await fetch(`/api/performance/employee-detail${query}`);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.employee) throw new Error(data?.error || 'Could not load this officer’s SPAS records.');
      setRecord(data); setGenerated(true);
      const year = `${financialYear}/${financialYear + 1}`;
      const signoffQuery = new URLSearchParams({ document: 'appraisee', financialYear: year, ...(isHR ? { employeeId: data.employee.id } : {}) });
      const signoffResponse = await fetch(`/api/performance/signoffs?${signoffQuery}`);
      setSignoff(signoffResponse.ok ? await signoffResponse.json() : null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not generate SPAS form.'); }
    finally { setLoading(false); }
  };

  const employee = record?.employee || {};
  const period = `${financialYear}/07/01 – ${financialYear + 1}/06/30`;
  const evaluation = useMemo(() => {
    const appraisals = record?.appraisals || [];
    const periodStart = new Date(financialYear, 6, 1); const periodEnd = new Date(financialYear + 1, 6, 1);
    const internRecord = (record?.internAppraisals || []).find((item: any) => item.submittedAt && new Date(item.submittedAt) >= periodStart && new Date(item.submittedAt) < periodEnd);
    const internDetail = parse(internRecord?.formData);
    const selected = appraisals.find((item: any) => item.period === fy && item.status === 'AppraiseeEvaluationSubmitted')
      || appraisals.find((item: any) => String(item.period).includes(String(financialYear)) && ['SubmittedToHR', 'ApprovedByHR'].includes(item.status));
    const detail = parse(selected?.selfAssessmentComments);
    const plans = (record?.workPlans || []).filter((plan: any) => plan.financialYear ? plan.financialYear === fy : !plan.year || Number(plan.year) === financialYear);
    const savedTargets = Array.isArray(detail.targets) ? detail.targets : [];
    const rows = plans.map((plan: any) => {
      const entered = savedTargets.find((item: any) => item.id === plan.id || item.target === (plan.target || plan.objective));
      const quarterly = (record?.quarterlyTargets || []).filter((item: any) => item.linkedWorkPlanId === plan.id && Number(item.year) === financialYear).map((item: any) => {
        const q = parse(item.detailsJson); return q.quarterlyResultAchieved || q.actualAchievement || q.completedActivities || '';
      }).filter(Boolean).join('; ');
      return { id: plan.id, target: plan.target || plan.annualTargets || plan.objective || '—', indicators: plan.performanceIndicators || '—', result: entered?.result || quarterly || '—', score: entered?.score || '—' };
    });
    if (!rows.length && Array.isArray(internDetail.workTasks)) internDetail.workTasks.forEach((task: any, index: number) => rows.push({ id: `intern-task-${index}`, target: task.task || '—', indicators: 'Internship task evaluation', result: task.outcome || '—', score: task.rating ? String(Number(task.rating) * 20) : '—' }));
    const additionalAssignments = (record?.additionalAssignments || []).filter((item: any) => !item.financialYear || item.financialYear === fy).map((item: any) => ({ ...item, rating: detail.assignmentRatings?.[item.id] || {} }));
    const numericScores = rows.map((item: any) => Number(item.score)).filter((score: number) => Number.isFinite(score));
    const total = numericScores.reduce((sum: number, score: number) => sum + score, 0);
    const mean = numericScores.length ? total / numericScores.length : Number(selected?.overallScore || 0);
    const rating = mean >= 101 ? 'Excellent' : mean >= 100 ? 'Very Good' : mean >= 80 ? 'Good' : mean >= 60 ? 'Fair' : 'Poor';
    const hrAppraisal = appraisals.find((item: any) => String(item.period).includes(String(financialYear)) && ['SubmittedToHR', 'ApprovedByHR'].includes(item.status));
    return { selected, hrAppraisal, internRecord, internDetail, detail, rows, additionalAssignments, total, mean, rating };
  }, [record, fy, financialYear]);

  const trainingNeeds = evaluation.detail.training || (evaluation.internDetail.courseworkRecommendations ? [{ need: 'Coursework / training recommendations', duration: '', supervisorComments: evaluation.internDetail.courseworkRecommendations }] : []);
  const comments = evaluation.detail.comments || evaluation.internDetail.outstandingQualities?.filter(Boolean).join('\n') || evaluation.hrAppraisal?.selfAssessmentComments || '—';
  const supervisor = record?.departmentHead?.name || employee.supervisorName || '—';
  const approvalStatus = evaluation.hrAppraisal?.status || evaluation.internRecord?.performanceSubmission?.status || evaluation.selected?.status || 'Draft / In progress';
  const companyName = employee.ministry || 'Uwezo Fund Oversight Board';

  const headers = ['Agreed Performance Targets', 'Performance Indicator(s)', 'Achieved Results in line with Performance Indicator', 'Performance Appraisal Score (%)'];
  const htmlDocument = () => `<html><head><meta charset="utf-8"><title>${formType} · ${escapeHtml(fy)}</title><style>body{font-family:Arial,sans-serif;color:#111;padding:22px}h1,h2,h3{text-align:center;margin:12px 0}h2{font-size:18px;text-decoration:underline}h3{font-size:13px}table{width:100%;border-collapse:collapse;margin:8px 0 16px}th,td{border:1px solid #555;padding:6px;font-size:10px;vertical-align:top}th{background:#eee}.signatures{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:16px 0}.no-print{display:none!important}</style></head><body><h1>PUBLIC SERVICE PERFORMANCE MANAGEMENT</h1><h2>PERFORMANCE APPRAISAL FORM · ${formType}</h2><p><b>Financial Year:</b> ${escapeHtml(fy)} · <b>Appraisal Period:</b> ${escapeHtml(period)}</p><h3>SECTION 1: OFFICER PERSONAL PARTICULARS</h3><table><tbody>${[['Ministry / State Department',companyName],['Directorate / Division',employee.dept],['Station',employee.dutyStation || employee.region],['Personal Number (P/No)',employee.payrollNumber || employee.employeeNumber],['Full Name',employee.fullName],['Designation',employee.position],['Job Group',employee.jobGroup || employee.grade],['Terms of Service',employee.employmentType],['Supervisor',supervisor],['Countersigning Officer','—']].map(([key,value])=>`<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(value || '—')}</td></tr>`).join('')}</tbody></table><h3>SECTION 2: PERFORMANCE TARGETS &amp; EVALUATION</h3><table><thead><tr>${headers.map(header=>`<th>${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${evaluation.rows.map((row:any)=>`<tr>${[row.target,row.indicators,row.result,row.score].map(value=>`<td>${escapeHtml(value)}</td>`).join('')}</tr>`).join('')}<tr><th colspan="2">Total Appraisal Score: ${evaluation.total.toFixed(1)}</th><th>Mean Score: ${evaluation.mean.toFixed(1)}%</th><th>${escapeHtml(evaluation.rating)}</th></tr></tbody></table><h3>TARGETS CHANGED OR ADDED DURING MID-YEAR REVIEW</h3><p>—</p><h3>ADDITIONAL ASSIGNMENTS</h3><table><thead><tr><th>Assignment</th><th>Achievement</th><th>Self Score (%)</th></tr></thead><tbody>${evaluation.additionalAssignments.map((item:any)=>`<tr><td>${escapeHtml(item.assignment)}</td><td>${escapeHtml(item.rating.result || item.achievements || '—')}</td><td>${escapeHtml(item.rating.score || '—')}</td></tr>`).join('')}</tbody></table><h3>MITIGATING FACTORS</h3><p>${escapeHtml(evaluation.detail.mitigatingFactors || '—')}</p>${formType === 'Form PSC 37A' ? `<h3>SECTION 3: PUBLIC SERVICE VALUES &amp; CORE COMPETENCIES</h3><table><thead><tr><th>Core Value / Competency</th><th>Self Rating</th></tr></thead><tbody>${Object.entries(evaluation.detail.coreValues || {}).map(([name,score])=>`<tr><td>${escapeHtml(name)}</td><td>${escapeHtml(score)}</td></tr>`).join('')}</tbody></table>` : ''}<h3>SECTION 4: STAFF TRAINING AND DEVELOPMENT NEEDS</h3><table><thead><tr><th>Identified Skill Gap / Training Need</th><th>Proposed Training / Intervention</th><th>Supervisor Recommendation</th></tr></thead><tbody>${trainingNeeds.map((item:any)=>`<tr><td>${escapeHtml(item.need)}</td><td>${escapeHtml(item.duration)}</td><td>${escapeHtml(item.supervisorComments || '—')}</td></tr>`).join('')}</tbody></table><h3>SECTION 5: COMMENTS &amp; SIGN-OFF</h3><p><b>Appraisee’s Comments:</b> ${escapeHtml(comments)}</p>${signatureBlockHtml(employee.fullName || '', supervisor || '', signoff)}<h3>SECTION 6: MPMC</h3><table><tbody>${[['Committee Moderated Score','—'],['Committee Remarks & Final Decision','—'],['Minute Reference Number & Date','—'],['Committee Chairperson signature','_____________________'],['Secretary (Head of HRM) signature','_____________________']].map(([key,value])=>`<tr><th>${escapeHtml(key)}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</tbody></table><p><b>Workflow Status:</b> ${escapeHtml(approvalStatus)}</p></body></html>`;

  const documentBody = () => htmlDocument().replace(/^[\s\S]*?<body>/i, '').replace(/<\/body>[\s\S]*$/i, '');
  const print = () => printDocument(`${formType}`, documentBody());
  const exportWord = () => downloadWord(`${formType}`, documentBody(), `spas-${fy.replace('/','-')}.doc`);
  const exportExcel = () => downloadExcel(`${formType}`, [headers, ...evaluation.rows.map((row: any) => [row.target, row.indicators, row.result, row.score])], `spas-${fy.replace('/','-')}.csv`);
  const exportPdf = () => void downloadPdf(`${formType}`, documentBody(), `spas-${fy.replace('/','-')}.pdf`);

  return <section className="mt-6 space-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:p-6">
    <h2 className="text-center text-lg font-bold text-gray-900">SPAS FORM</h2>
    <div className="flex flex-wrap items-end gap-3 rounded-lg bg-gray-50 p-4">{isHR && <label className="text-sm font-medium">Officer<select value={selectedEmployee} onChange={event=>setSelectedEmployee(event.target.value)} className="mt-1 block min-w-64 rounded border bg-white px-3 py-2"><option value="">Select officer</option>{staff.map(item=><option key={item.id} value={item.id}>{item.fullName} · {item.employeeNumber}</option>)}</select></label>}<label className="text-sm font-medium">Financial Year<select value={financialYear} onChange={event=>setFinancialYear(Number(event.target.value))} className="mt-1 block rounded border bg-white px-3 py-2">{Array.from({length:8},(_,i)=>currentFY()-5+i).map(year=><option key={year} value={year}>{year}/{year+1}</option>)}</select></label><button onClick={()=>void generate()} disabled={loading} className="rounded-lg bg-[#801b70] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{loading?'Generating…':'View / Generate'}</button></div>
    {error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {generated&&<><div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"><div><p className="text-center text-xs font-semibold uppercase tracking-wide text-gray-500">Public Service Performance Management</p><h3 className="text-center text-lg font-bold underline">{formType} — {fy}</h3><p className="mt-1 text-sm text-gray-600">{employee.fullName} · P/No {employee.payrollNumber||employee.employeeNumber||'—'} · {employee.position||'—'} · Job Group {employee.jobGroup||employee.grade||'—'} · {employee.dept} · {employee.dutyStation||employee.region||'—'}</p></div><span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-800">{approvalStatus}</span></div>
      <div className="flex flex-wrap gap-2 print:hidden"><button onClick={print} className="rounded border px-3 py-2 text-sm">Print</button><button onClick={exportPdf} className="rounded bg-[#801b70] px-3 py-2 text-sm font-semibold text-white">Export PDF</button><button onClick={exportWord} className="rounded border px-3 py-2 text-sm">Export Word</button><button onClick={exportExcel} className="rounded border px-3 py-2 text-sm">Export Excel</button></div>
      <section className="rounded border p-4"><h4 className="mb-3 text-center font-bold">SECTION 1: OFFICER PERSONAL PARTICULARS &amp; APPRAISAL PERIOD</h4><div className="grid gap-x-6 gap-y-2 text-sm md:grid-cols-2">{[['Ministry / State Department',companyName],['Directorate / Division',employee.dept],['Station',employee.dutyStation||employee.region],['Personal Number (P/No)',employee.payrollNumber||employee.employeeNumber],['Full Name',employee.fullName],['Designation',employee.position],['Job Group',employee.jobGroup||employee.grade],['Terms of Service',employee.employmentType],['Appraisal Period',period],['Supervisor',supervisor],['Countersigning Officer','—']].map(([label,value])=><p key={label}><b>{label}:</b> {value||'—'}</p>)}</div></section>
      <section className="overflow-x-auto rounded border"><h4 className="bg-gray-100 p-3 text-center font-bold">SECTION 2: PERFORMANCE TARGETS &amp; EVALUATION MATRIX</h4><table className="w-full min-w-[900px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{headers.map(title=><th key={title} className="border border-white/20 px-3 py-2 text-left">{title}</th>)}</tr></thead><tbody>{evaluation.rows.map((row:any)=><tr key={row.id}>{[row.target,row.indicators,row.result,row.score].map((value:string,index:number)=><td key={index} className="border px-3 py-2 align-top">{value}</td>)}</tr>)}<tr className="bg-gray-50 font-semibold"><td className="border px-3 py-2" colSpan={2}>Total Appraisal Score: {evaluation.total.toFixed(1)}</td><td className="border px-3 py-2">Mean Score: {evaluation.mean.toFixed(1)}%</td><td className="border px-3 py-2">Rating: {evaluation.rating}</td></tr></tbody></table><div className="grid gap-4 p-4 md:grid-cols-2"><div><h5 className="font-semibold">Targets Changed or Added During Mid-Year Review</h5><p className="text-sm text-gray-500">No variations recorded.</p></div><div><h5 className="font-semibold">Mitigating Factors</h5><p className="whitespace-pre-wrap text-sm">{evaluation.detail.mitigatingFactors||'—'}</p></div></div><div className="overflow-x-auto"><h5 className="px-4 font-semibold">Additional Assignments</h5><table className="w-full text-sm"><thead><tr className="bg-gray-50"><th className="border px-3 py-2 text-left">Assignment</th><th className="border px-3 py-2 text-left">Achievement</th><th className="border px-3 py-2 text-left">Score (%)</th></tr></thead><tbody>{evaluation.additionalAssignments.map((item:any)=><tr key={item.id}><td className="border px-3 py-2">{item.assignment}</td><td className="border px-3 py-2">{item.rating.result||item.achievements||'—'}</td><td className="border px-3 py-2">{item.rating.score||'—'}</td></tr>)}</tbody></table></div></section>
      {formType==='Form PSC 37A'&&<section className="overflow-x-auto rounded border"><h4 className="bg-gray-100 p-3 text-center font-bold">SECTION 3: PUBLIC SERVICE VALUES &amp; CORE COMPETENCIES</h4><table className="w-full text-sm"><thead className="bg-[#801b70] text-white"><tr><th className="border px-3 py-2 text-left">Value / Competency</th><th className="border px-3 py-2 text-left">Agreed Rating</th></tr></thead><tbody>{Object.entries(evaluation.detail.coreValues||{}).map(([name,value])=><tr key={name}><td className="border px-3 py-2">{name}</td><td className="border px-3 py-2">{String(value)}</td></tr>)}</tbody></table></section>}
      <section className="overflow-x-auto rounded border"><h4 className="bg-gray-100 p-3 text-center font-bold">SECTION 4: STAFF TRAINING AND DEVELOPMENT NEEDS</h4><table className="w-full min-w-[700px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{['Identified Skill Gaps / Training Needs','Proposed Training / Intervention','Supervisor Recommendation'].map(title=><th key={title} className="border border-white/20 px-3 py-2 text-left">{title}</th>)}</tr></thead><tbody>{trainingNeeds.map((item:any,index:number)=><tr key={item.id||index}><td className="border px-3 py-2">{item.need||'—'}</td><td className="border px-3 py-2">{item.duration||'—'}</td><td className="border px-3 py-2">{item.supervisorComments||'—'}</td></tr>)}</tbody></table></section>
      <section className="rounded border p-4"><h4 className="mb-3 text-center font-bold">SECTION 5: COMMENTS &amp; SIGN-OFF</h4><p className="whitespace-pre-wrap text-sm"><b>Appraisee’s Comments:</b> {comments}</p><div className="mt-5 space-y-6 text-sm"><div><p>Appraisee: {employee.fullName}</p><p className="mt-4">Signature: {signoff?.appraiseeSignature?.startsWith('data:image') ? <img src={signoff.appraiseeSignature} alt="Appraisee signature" className="inline-block h-14 align-middle" /> : '______________________________'}</p><p className="mt-2">Date: {signoff?.appraiseeSignedAt ? new Date(signoff.appraiseeSignedAt).toLocaleDateString('en-GB') : '__________________'}</p></div><div><p>Supervisor: {supervisor}</p>{signoff?.supervisorComment ? <p className="mt-2 whitespace-pre-wrap">{signoff.supervisorComment}</p> : null}<p className="mt-4">Signature: {signoff?.supervisorSignature?.startsWith('data:image') ? <img src={signoff.supervisorSignature} alt="Supervisor signature" className="inline-block h-14 align-middle" /> : '______________________________'}</p><p className="mt-2">Date: {signoff?.supervisorSignedAt ? new Date(signoff.supervisorSignedAt).toLocaleDateString('en-GB') : '__________________'}</p></div></div></section>
      <section className="rounded border p-4"><h4 className="mb-3 text-center font-bold">SECTION 6: MINISTERIAL / INSTITUTIONAL PERFORMANCE MANAGEMENT COMMITTEE (MPMC)</h4><div className="grid gap-3 text-sm md:grid-cols-2"><p><b>Committee Moderated Score:</b> —</p><p><b>Minute Reference Number &amp; Date:</b> —</p><p className="md:col-span-2"><b>Committee Remarks &amp; Final Decision:</b> —</p><p>Chairperson signature: ____________________</p><p>Secretary (Head of HRM) signature: ____________________</p></div></section></>}
  </section>;
}
