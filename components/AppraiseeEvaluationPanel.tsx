'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';
import SignatureLines from './SignatureLines';

type TargetRow = { id: string; target: string; indicators: string; result: string; score: string };
type TrainingRow = { id: string; need: string; duration: string; appraiseeComments: string; supervisorComments: string };
type AssignmentRow = { id: string; financialYear?: string; assignment: string; dateAssigned?: string; assignedBy?: string; completionDate?: string; status?: string };
const readJson = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
const activeYear = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const CORE_VALUES = ['Integrity', 'Professionalism', 'Accountability', 'Teamwork', 'Customer Focus', 'Innovation'];
const displayDate = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '—';

// Fallback for HTTP (non-secure contexts)
const generateId = () => {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

export default function AppraiseeEvaluationPanel() {
  const { user } = useAuth();
  const [record, setRecord] = useState<any>(null);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [financialYear, setFinancialYear] = useState(activeYear());
  const [targets, setTargets] = useState<TargetRow[]>([]);
  const [training, setTraining] = useState<TrainingRow[]>([{ id: generateId(), need: '', duration: '', appraiseeComments: '', supervisorComments: '' }]);
  const [comments, setComments] = useState('');
  const [coreValues, setCoreValues] = useState<Record<string, string>>({});
  const [assignmentRatings, setAssignmentRatings] = useState<Record<string, { result: string; score: string }>>({});
  const [evaluationStatus, setEvaluationStatus] = useState<'Draft' | 'Submitted'>('Draft');
  const [gradedAppraisal, setGradedAppraisal] = useState<any>(null);
  const [disagreement, setDisagreement] = useState('');
  const [signature, setSignature] = useState('');
  const [signatureEpoch, setSignatureEpoch] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const years = useMemo(() => Array.from({ length: 3 }, (_, i) => activeYear() - i), []);
  const total = targets.reduce((sum, row) => sum + (Number(row.score) || 0), 0);
  const mean = targets.length ? total / targets.length : 0;
  const group = String(record?.employee?.jobGroup || record?.employee?.grade || '');
  const groupLetter = group.match(/\b([A-Z])\b/i)?.[1]?.toUpperCase() || '';
  const isSeniorForm = groupLetter >= 'J';
  const periodAssignments = assignments.filter(item => !item.financialYear || item.financialYear === `${financialYear}/${financialYear + 1}`);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [response, assignmentResponse] = await Promise.all([fetch('/api/performance/employee-detail'), fetch('/api/performance/additional-assignments')]);
      const data = await response.json().catch(() => null);
      const assignmentData = assignmentResponse.ok ? await assignmentResponse.json().catch(() => []) : [];
      if (!response.ok || !data?.employee) throw new Error(data?.error || 'Could not load your performance record.');
      if (cancelled) return;
      setRecord(data);
      setAssignments(Array.isArray(assignmentData) ? assignmentData : []);
      const period = `${financialYear}/${financialYear + 1}`;
      const saved = (data.appraisals || []).find((item: any) => item.period === period && ['AppraiseeEvaluationDraft', 'AppraiseeEvaluationSubmitted'].includes(item.status));
      const graded = (data.appraisals || []).find((item: any) => item.period === period && ['AwaitingApplicantAcknowledgement','AwaitingCountersignature','AppraisalSubmittedToHR','ApprovedByHR'].includes(item.status));
      setGradedAppraisal(graded || null);
      if (saved?.selfAssessmentComments) {
        setEvaluationStatus(saved.status === 'AppraiseeEvaluationSubmitted' ? 'Submitted' : 'Draft');
        const details = readJson(saved.selfAssessmentComments);
        if (details.formVersion === 1) {
          setTargets(details.targets || []);
          setTraining(details.training?.length ? details.training : [{ id: generateId(), need: '', duration: '', appraiseeComments: '', supervisorComments: '' }]);
          setComments(details.comments || '');
          setSignature(details.signature || '');
          setCoreValues(details.coreValues || {});
          setAssignmentRatings(details.assignmentRatings || {});
        }
      } else {
        setEvaluationStatus('Draft');
        setTraining([{ id: generateId(), need: '', duration: '', appraiseeComments: '', supervisorComments: '' }]);
        setComments('');
        setSignature('');
        setCoreValues({});
        setAssignmentRatings({});
        const plans = (data.workPlans || []).filter((plan: any) => !plan.financialYear || plan.financialYear === period || Number(plan.year) === financialYear);
        setTargets(plans.map((plan: any) => {
          const achievement = (data.quarterlyTargets || []).filter((item: any) => item.linkedWorkPlanId === plan.id && Number(item.year) === financialYear).flatMap((item: any) => {
            const details = readJson(item.detailsJson);
            return [details.quarterlyResultAchieved || details.actualAchievement || ''];
          }).filter(Boolean).join('; ');
          return { id: plan.id, target: plan.target || plan.objective || '', indicators: plan.performanceIndicators || plan.annualTargets || '', result: achievement, score: '' };
        }));
      }
    };
    void load().catch(error => { if (!cancelled) setNotice(error instanceof Error ? error.message : 'Could not load appraisee evaluation.'); });
    return () => { cancelled = true; };
  }, [financialYear]);

  const clearSignature = () => { setSignature(''); setSignatureEpoch(epoch => epoch + 1); };
  const updateTarget = (id: string, key: 'result' | 'score', value: string) => { clearSignature(); setTargets(rows => rows.map(row => row.id === id ? { ...row, [key]: value } : row)); };
  const updateTraining = (id: string, key: keyof Omit<TrainingRow, 'id'>, value: string) => { clearSignature(); setTraining(rows => rows.map(row => row.id === id ? { ...row, [key]: value } : row)); };
  const save = async (action: 'draft' | 'submit') => {
    if (evaluationStatus === 'Submitted' || gradedAppraisal) return;
    if (!signature.startsWith('data:image')) { setNotice('Draw your signature before saving.'); return; }
    if (targets.some(row => row.score && (Number(row.score) < 0 || Number(row.score) > 100)) || Object.values(assignmentRatings).some(row => row.score && (Number(row.score) < 0 || Number(row.score) > 100))) { setNotice('Performance scores must be between 0 and 100.'); return; }
    setSaving(true); setNotice('');
    try {
      const response = await fetch('/api/performance/appraisee-evaluation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, financialYear: `${financialYear}/${financialYear + 1}`, targets, training, comments, coreValues, assignmentRatings, signature }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save appraisee evaluation.');
      setEvaluationStatus('Draft');
      setNotice('Appraisee evaluation saved.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save appraisee evaluation.'); }
    finally { setSaving(false); }
  };

  const acknowledge = async (action: 'acknowledge'|'disagree') => {
    if (!gradedAppraisal) return;
    if (action === 'disagree' && !disagreement.trim()) { setNotice('Explain why you disagree with the agreed score.'); return; }
    setSaving(true); setNotice('');
    try {
      const response = await fetch(`/api/performance/appraisals/${gradedAppraisal.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, disagreement }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not submit your acknowledgement.');
      setGradedAppraisal(data.appraisal || { ...gradedAppraisal, status: data.status, appraiseeAcknowledgedAt: new Date().toISOString(), appraiseeDisagrees: action === 'disagree', appraiseeDisagreement: disagreement });
      setNotice(action === 'acknowledge' ? 'Acknowledgement saved. Your evaluation is now with the countersigning officer.' : 'Your disagreement has been recorded and sent to the countersigning officer.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not submit acknowledgement.'); }
    finally { setSaving(false); }
  };

  const cell = 'border border-gray-300 px-3 py-2 align-top';
  const input = 'w-full min-w-32 rounded border border-gray-300 bg-white p-2 text-sm';
  return <section className="mt-6 space-y-5 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:p-6">
    <h2 className="text-center text-lg font-bold uppercase text-gray-900">Appraisee Evaluation</h2>
    <div className="overflow-x-auto"><table className="w-full border-collapse text-sm"><tbody>
      <tr><th className={`${cell} w-40 bg-gray-50 text-left`}>Vote:</th><td className={cell}>Uwezo Fund Oversight Board</td></tr>
      <tr><th className={`${cell} bg-gray-50 text-left`}>Head:</th><td className={cell}>{record?.employee?.dept || 'Not recorded'}</td></tr>
      <tr><th className={`${cell} bg-gray-50 text-left`}>Sub-Head:</th><td className={cell}>{record?.employee?.dutyStation || record?.employee?.region || 'Headquarters'}</td></tr>
      <tr><th className={`${cell} bg-gray-50 text-left`}>Full Names:</th><td className={cell}>{record?.employee?.fullName || user?.name || '—'}</td></tr>
      <tr><th className={`${cell} bg-gray-50 text-left`}>Financial Year:</th><td className={cell}><select value={financialYear} onChange={event => { setSignatureEpoch(0); setFinancialYear(Number(event.target.value)); }} className={input}>{years.map(year => <option key={year} value={year}>{year}/{year + 1}</option>)}</select></td></tr>
    </tbody></table></div>

    <div className="overflow-x-auto rounded border"><h3 className="bg-gray-100 px-3 py-3 text-center font-bold">PERFORMANCE TARGETS</h3><table className="w-full min-w-[900px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{['No', 'Agreed Performance Targets', 'Performance Indicators', 'Result Achieved', 'Performance Score(%)'].map(name => <th key={name} className="border border-white/30 px-3 py-2 text-left">{name}</th>)}</tr></thead><tbody>{targets.length ? targets.map((row, index) => <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{row.target || '—'}</td><td className={cell}>{row.indicators || '—'}</td><td className={cell}><textarea disabled={evaluationStatus === 'Submitted'} rows={2} value={row.result} onChange={e => updateTarget(row.id, 'result', e.target.value)} className={`${input} disabled:bg-gray-100`} /></td><td className={cell}><input disabled={evaluationStatus === 'Submitted'} type="number" min="0" max="100" value={row.score} onChange={e => updateTarget(row.id, 'score', e.target.value)} className={`${input} disabled:bg-gray-100`} /></td></tr>) : <tr><td className={cell} colSpan={5}></td></tr>}</tbody></table>
      <div className="grid grid-cols-2 border-t text-sm"><div className={`${cell} font-semibold`}>Total Score on Performance Targets: {total.toFixed(0)}</div><div className={`${cell} font-semibold`}>Mean Score on Performance Target(%): {mean.toFixed(1)}</div></div>
    </div>

    <div className="overflow-x-auto rounded border"><h3 className="bg-gray-100 px-3 py-3 text-center font-bold">ADDITIONAL ASSIGNMENTS</h3><table className="w-full min-w-[800px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{['No', 'Assignment', 'Result Achieved', 'Performance Score(%)'].map(name => <th key={name} className="border border-white/30 px-3 py-2 text-left">{name}</th>)}</tr></thead><tbody>{periodAssignments.length ? periodAssignments.map((row, index) => { const rating = assignmentRatings[row.id] || { result: '', score: '' }; return <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{row.assignment}</td><td className={cell}><textarea disabled={evaluationStatus === 'Submitted'} rows={2} value={rating.result} onChange={event => { clearSignature(); setAssignmentRatings(current => ({ ...current, [row.id]: { ...rating, result: event.target.value } })); }} className={`${input} disabled:bg-gray-100`} /></td><td className={cell}><input disabled={evaluationStatus === 'Submitted'} type="number" min="0" max="100" value={rating.score} onChange={event => { clearSignature(); setAssignmentRatings(current => ({ ...current, [row.id]: { ...rating, score: event.target.value } })); }} className={`${input} disabled:bg-gray-100`} /></td></tr>; }) : <tr><td className={cell} colSpan={4}></td></tr>}</tbody></table></div>

    <div className="overflow-x-auto rounded border"><h3 className="bg-gray-100 px-3 py-3 text-center font-bold">STAFF TRAINING AND DEVELOPMENT PLAN</h3><table className="w-full min-w-[900px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{['No', "Appraisee's training and development needs", 'Training Duration', 'Appraisee Training Comments', 'Supervisor Comments', 'Execute'].map(name => <th key={name} className="border border-white/30 px-3 py-2 text-left">{name}</th>)}</tr></thead><tbody>{training.map((row, index) => <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}><textarea disabled={evaluationStatus === 'Submitted'} rows={2} value={row.need} onChange={e => updateTraining(row.id, 'need', e.target.value)} className={`${input} disabled:bg-gray-100`} /></td><td className={cell}><input disabled={evaluationStatus === 'Submitted'} value={row.duration} onChange={e => updateTraining(row.id, 'duration', e.target.value)} className={`${input} disabled:bg-gray-100`} placeholder="e.g. 5 days" /></td><td className={cell}><textarea disabled={evaluationStatus === 'Submitted'} rows={2} value={row.appraiseeComments} onChange={e => updateTraining(row.id, 'appraiseeComments', e.target.value)} className={`${input} disabled:bg-gray-100`} /></td><td className={cell}><textarea readOnly rows={2} value={row.supervisorComments} placeholder="For supervisor comments" className={`${input} bg-gray-100`} /></td><td className={cell}><button type="button" disabled={evaluationStatus === 'Submitted'} onClick={() => { clearSignature(); setTraining(rows => rows.filter(item => item.id !== row.id)); }} className="rounded border px-3 py-2 text-xs text-red-700 disabled:opacity-50">Remove</button></td></tr>)}</tbody></table><button type="button" disabled={evaluationStatus === 'Submitted'} onClick={() => { clearSignature(); setTraining(rows => [...rows, { id: generateId(), need: '', duration: '', appraiseeComments: '', supervisorComments: '' }]); }} className="m-3 rounded border border-[#801b70] px-3 py-2 text-sm font-semibold text-[#801b70] disabled:opacity-50">Add training need</button></div>

    <div className="overflow-hidden rounded border"><h3 className="border-b bg-gray-100 px-3 py-3 text-center font-bold">APPRAISEE END OF YEAR EVALUATION</h3><label className="block p-3 text-sm font-semibold">Appraisee&apos;s comments on performance including any mitigating factors:<textarea disabled={evaluationStatus === 'Submitted'} rows={5} value={comments} onChange={event => { clearSignature(); setComments(event.target.value); }} className={`${input} mt-2 disabled:bg-gray-100`} /></label></div>
    <SignatureLines financialYear={`${financialYear}/${financialYear + 1}`} audience="appraisee" appraiseeName={record?.employee?.fullName || user?.name || ''} supervisorName={record?.departmentHead?.name || ''} onAppraiseeSignature={setSignature} resign={signatureEpoch} />
    {notice && <p role="status" className="text-sm text-[#801b70]">{notice}</p>}
    <div className="flex justify-end"><button type="button" onClick={() => void save('draft')} disabled={saving || evaluationStatus === 'Submitted'} className="rounded bg-[#801b70] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
  </section>;
}