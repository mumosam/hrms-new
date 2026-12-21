'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';
import SignatureLines from './SignatureLines';
import { signatureBlockHtml } from '../lib/signatureBlock';
import { downloadExcel, downloadPdf, downloadWord, printDocument } from '../lib/uwezoDocument';

const activeFY = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const QUARTERS = [
  { id: 'Q1', label: 'Quarter 1: Jul–Sep' }, { id: 'Q2', label: 'Quarter 2: Oct–Dec' },
  { id: 'Q3', label: 'Quarter 3: Jan–Mar' }, { id: 'Q4', label: 'Quarter 4: Apr–Jun' },
];
const parse = (raw?: string | null) => { try { return raw ? JSON.parse(raw) : {}; } catch { return {}; } };
const dateOnly = (raw?: string | null) => raw ? new Date(raw).toLocaleDateString('en-GB') : '—';
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char));

export default function QuarterlyReportPanel() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [quarterly, setQuarterly] = useState<any[]>([]);
  const [objectives, setObjectives] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [staffOptions, setStaffOptions] = useState<any[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [financialYear, setFinancialYear] = useState(activeFY());
  const [quarter, setQuarter] = useState('Q1');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [signoff, setSignoff] = useState<any>(null);
  const isHR = ['hr', 'admin', 'hos'].includes(String(user?.role || '').toLowerCase());
  const isHOS = String(user?.role || '').toLowerCase() === 'hos';
  const fyLabel = `${financialYear}/${financialYear + 1}`;
  const reportRows = useMemo(() => {
    const selectedPlans = plans.filter(plan => {
      const matchesFY = plan.financialYear ? plan.financialYear === fyLabel : !plan.year || Number(plan.year) === financialYear;
      return matchesFY;
    });
    const logs = quarterly.filter(log => Number(log.year) === financialYear && (quarter === 'All' || log.quarter === quarter));
    const includedPlans = selectedPlans.filter(plan => logs.some(log => log.linkedWorkPlanId === plan.id || (!log.linkedWorkPlanId && log.title === (plan.target || plan.title || plan.objective))));
    return includedPlans.flatMap(plan => logs.filter(log => log.linkedWorkPlanId === plan.id || (!log.linkedWorkPlanId && log.title === (plan.target || plan.title || plan.objective))).map(log => {
      const details = parse(log.detailsJson);
      const objective = objectives.find(item => item.id === plan.linkedTargetId)?.title || plan.linkedTargetTitle || details.departmentalObjective || plan.objective || '—';
      const activity = details.quarterlyActivities || details.completedActivities || details.quarterlyResultAchieved || details.actualAchievement || details.appraiseeComments || '—';
      const rawPercent = details.achievementPercentage ?? details.progressPercentage ?? (Number(log.progress) > 0 ? log.progress : null);
      const status = details.performanceStatus || details.status || (Number(rawPercent) >= 100 ? 'Completed' : Number(rawPercent) > 0 ? 'Ongoing' : (details.quarterlyResultAchieved || details.actualAchievement || details.completedActivities) ? 'Reported' : log.status || 'Not Started');
      const percent = rawPercent;
      return { id: log.id, objective, target: plan.target || plan.annualTargets || plan.title || plan.objective || '—', indicators: plan.performanceIndicators || details.performanceIndicators || '—', activity, status: `${status}${percent !== null && percent !== undefined && percent !== '' ? ` · ${percent}%` : ''}`, challenges: details.challenges || details.mitigatingFactors || '—', remarks: details.supervisorComments || details.hodComments || details.supervisorRemarks || '—' };
    }));
  }, [plans, quarterly, objectives, financialYear, fyLabel, quarter]);

  useEffect(() => {
    if (!isHR) return;
    let cancelled = false;
    const request = isHOS ? fetch('/api/performance/submissions?kind=planning').then(response => response.json()).then(data => Array.isArray(data) ? data.map((item: any) => item.employee).filter(Boolean) : []) : fetch('/api/hr/employees').then(response => response.json()).then(data => Array.isArray(data) ? data : Array.isArray(data?.employees) ? data.employees : []);
    void request.then(rows => {
      const unique = Array.from(new Map(rows.map((item: any) => [item.id, item])).values());
      if (!cancelled) setStaffOptions(unique);
    }).catch(() => { if (!cancelled) setStaffOptions([]); });
    return () => { cancelled = true; };
  }, [isHR]);

  const generate = async () => {
    setLoading(true); setError(''); setGenerated(false);
    try {
      if (isHR && !selectedStaffId) throw new Error('Select an employee or intern before generating the report.');
      const employeeQuery = isHR ? `?employeeId=${encodeURIComponent(selectedStaffId)}` : '';
      const [detailResponse, objectiveResponse, submissionResponse] = await Promise.all([
        fetch(`/api/performance/employee-detail${employeeQuery}`), fetch(`/api/performance/department-targets?${isHR ? 'all=1' : `dept=${encodeURIComponent(user?.dept || '')}`}`), fetch(`/api/performance/submissions${isHR ? `?employeeId=${encodeURIComponent(selectedStaffId)}&kind=planning` : ''}`),
      ]);
      const [detail, objectiveRows, submissionRows] = await Promise.all([detailResponse.json(), objectiveResponse.json(), submissionResponse.json()]);
      if (!detailResponse.ok || !detail?.employee) throw new Error(detail?.error || 'Could not load the officer’s performance record.');
      if (!objectiveResponse.ok) throw new Error(objectiveRows?.error || 'Could not load departmental objectives.');
      if (!submissionResponse.ok) throw new Error(submissionRows?.error || 'Could not verify workplan approval.');
      setProfile(detail.employee); setPlans(Array.isArray(detail.workPlans) ? detail.workPlans : []); setQuarterly(Array.isArray(detail.quarterlyTargets) ? detail.quarterlyTargets : []); setObjectives(Array.isArray(objectiveRows) ? objectiveRows : []); setSubmissions(Array.isArray(submissionRows) ? submissionRows : []); setSupervisor(detail.departmentHead?.name || ''); setGenerated(true);
      const signoffQuery = new URLSearchParams({ document: 'appraisee', financialYear: `${financialYear}/${financialYear + 1}`, ...(isHR ? { employeeId: detail.employee.id } : {}) });
      const signoffResponse = await fetch(`/api/performance/signoffs?${signoffQuery}`);
      setSignoff(signoffResponse.ok ? await signoffResponse.json() : null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not generate quarterly report.'); }
    finally { setLoading(false); }
  };

  const approvedPlan = submissions.some(item => {
    if (item.stage !== 'planning' || item.status !== 'PlanningApproved') return false;
    if (!item.submittedAt) return true;
    const submittedAt = new Date(item.submittedAt);
    return submittedAt >= new Date(financialYear, 6, 1) && submittedAt < new Date(financialYear + 1, 6, 1);
  });
  const staffName = profile?.fullName || user?.name || '—';
  const headers = ['Departmental / Unit Objective', 'Agreed Performance Target', 'Performance Indicator(s)', 'Quarterly Activities / Achievements', 'Status / Percentage (%) Done', 'Challenges / Mitigating Factors', "Supervisor’s Remarks"];
  const reportBody = () => `<h2>QUARTERLY PERFORMANCE REPORT</h2><p>Financial Year: ${esc(fyLabel)} · ${esc(quarter === 'All' ? 'All Quarters' : QUARTERS.find(item => item.id === quarter)?.label)}</p><p>${esc(staffName)} · P/No ${esc(profile?.payrollNumber || profile?.employeeNumber || '—')} · ${esc(profile?.position || '—')} · ${esc(profile?.dept || user?.dept || '—')} · ${esc(profile?.dutyStation || profile?.region || '—')}</p><table><thead><tr>${headers.map(label => `<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${reportRows.map(row => `<tr>${[row.objective,row.target,row.indicators,row.activity,row.status,row.challenges,row.remarks].map(value => `<td>${esc(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>${signatureBlockHtml(staffName, supervisor || '', signoff)}`;
  const fileStem = `quarterly-report-${fyLabel.replace('/', '-')}-${quarter}`;
  const print = () => printDocument('Quarterly Performance Report', reportBody());
  const exportWord = () => downloadWord('Quarterly Performance Report', reportBody(), `${fileStem}.doc`);
  const exportExcel = () => downloadExcel('Quarterly Performance Report', [headers, ...reportRows.map(row => [row.objective,row.target,row.indicators,row.activity,row.status,row.challenges,row.remarks])], `${fileStem}.csv`);
  const exportPdf = () => void downloadPdf('Quarterly Performance Report', reportBody(), `${fileStem}.pdf`);
  const years = Array.from({ length: 6 }, (_, index) => activeFY() - 2 + index);

  return <section className="mt-6 space-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:p-6">
    <h2 className="text-center text-lg font-bold text-gray-900">QUARTERLY PERFORMANCE REPORT</h2>
    <div className="flex flex-wrap items-end gap-3 rounded-lg bg-gray-50 p-4">{isHR && <label className="text-sm font-medium">Appraisee<select value={selectedStaffId} onChange={event => setSelectedStaffId(event.target.value)} className="mt-1 block min-w-64 rounded border border-gray-300 bg-white px-3 py-2"><option value="">Select an employee or intern</option>{staffOptions.map(item => <option key={item.id} value={item.id}>{item.fullName} · {item.dept || 'No department'}{item.isIntern ? ' · Intern' : ''}</option>)}</select></label>}<label className="text-sm font-medium">Financial Year<select value={financialYear} onChange={event => setFinancialYear(Number(event.target.value))} className="mt-1 block rounded border border-gray-300 bg-white px-3 py-2">{years.map(year => <option key={year} value={year}>{year}/{year + 1}</option>)}</select></label><label className="text-sm font-medium">Quarter<select value={quarter} onChange={event => setQuarter(event.target.value)} className="mt-1 block min-w-56 rounded border border-gray-300 bg-white px-3 py-2"><option value="All">All Quarters</option>{QUARTERS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><button type="button" disabled={loading} onClick={() => void generate()} className="rounded-lg bg-[#801b70] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Generating…' : 'View / Generate'}</button></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {generated && <><p className="text-center text-sm">{fyLabel} · {quarter === 'All' ? 'All Quarters' : QUARTERS.find(item => item.id === quarter)?.label} · {staffName} · {profile?.payrollNumber || profile?.employeeNumber || ''} · {profile?.dept || user?.dept || ''}</p>
      <div className="flex flex-wrap gap-2 print:hidden"><button onClick={print} className="rounded-lg border px-3 py-2 text-sm">Print</button><button onClick={exportPdf} className="rounded-lg bg-[#801b70] px-3 py-2 text-sm font-semibold text-white">Export PDF</button><button onClick={exportWord} className="rounded-lg border px-3 py-2 text-sm">Export Word</button><button onClick={exportExcel} className="rounded-lg border px-3 py-2 text-sm">Export Excel</button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1200px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{headers.map(label => <th key={label} className="border border-white/25 px-3 py-3 text-left">{label}</th>)}</tr></thead><tbody>{reportRows.length ? reportRows.map(row => <tr key={row.id}><td className="border px-3 py-2 align-top">{row.objective}</td><td className="border px-3 py-2 align-top">{row.target}</td><td className="border px-3 py-2 align-top">{row.indicators}</td><td className="border px-3 py-2 align-top">{row.activity}</td><td className="border px-3 py-2 align-top">{row.status}</td><td className="border px-3 py-2 align-top">{row.challenges}</td><td className="border px-3 py-2 align-top">{row.remarks}</td></tr>) : <tr><td colSpan={7} className="border px-3 py-8"></td></tr>}</tbody></table></div>
      <div className="border-t pt-5"><SignatureLines financialYear={fyLabel} audience={isHR ? 'view' : 'appraisee'} employeeId={isHR ? profile?.id : undefined} appraiseeName={staffName} supervisorName={supervisor || ''} /></div></>}
  </section>;
}
