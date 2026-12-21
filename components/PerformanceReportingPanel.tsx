'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/authContext';
import PerformanceSubmissionControl from './PerformanceSubmissionControl';

type ReportTarget = { id: string; title: string; quarter: string; year: number; target: string; progress: number; detailsJson?: string | null };
type ReportPlan = { id: string; title: string; objective: string; reportJson?: string | null; status: string };
const readDetails = (raw?: string | null) => { try { return raw ? JSON.parse(raw) : {}; } catch { return {}; } };

export default function PerformanceReportingPanel() {
  const { user } = useAuth();
  const [targets, setTargets] = useState<ReportTarget[]>([]);
  const [plans, setPlans] = useState<ReportPlan[]>([]);
  const [planningApproved, setPlanningApproved] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Record<string, any>>>({});
  const [planDrafts, setPlanDrafts] = useState<Record<string, Record<string, any>>>({});
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const employeeId = user?.employeeId || user?.id || '';
  const load = useCallback(async () => {
    if (!employeeId) return;
    const [response, plansResponse, submissionsResponse] = await Promise.all([fetch(`/api/performance/quarterly?employeeId=${encodeURIComponent(employeeId)}`), fetch(`/api/performance/workplans?employeeId=${encodeURIComponent(employeeId)}`), fetch('/api/performance/submissions')]);
    const rows = response.ok ? await response.json() : [];
    const workplans = plansResponse.ok ? await plansResponse.json() : [];
    const submissions = submissionsResponse.ok ? await submissionsResponse.json() : [];
    setPlanningApproved(Array.isArray(submissions) && submissions.some((submission: any) => submission.stage === 'planning' && submission.status === 'PlanningApproved'));
    setTargets(Array.isArray(rows) ? rows : []);
    setDrafts(Object.fromEntries((Array.isArray(rows) ? rows : []).map((row: ReportTarget) => [row.id, readDetails(row.detailsJson)])));
    setPlans(Array.isArray(workplans) ? workplans : []);
    setPlanDrafts(Object.fromEntries((Array.isArray(workplans) ? workplans : []).map((plan: ReportPlan) => [plan.id, readDetails(plan.reportJson)])));
  }, [employeeId]);
  useEffect(() => { void load(); }, [load]);
  const save = async (target: ReportTarget) => {
    setBusyId(target.id); setNotice('');
    try {
      const fields = drafts[target.id] || {};
      const response = await fetch(`/api/performance/quarterly/${target.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...target, reportUpdate: true, detailsJson: fields, progress: Number(fields.achievementPercentage || target.progress || 0), status: Number(fields.achievementPercentage || 0) >= 100 ? 'Completed' : 'In Progress' }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this performance report.');
      setNotice('Performance report saved. Submit it to your HOD when it is ready.');
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save this performance report.'); }
    finally { setBusyId(''); }
  };
  const savePlan = async (plan: ReportPlan) => {
    setBusyId(plan.id); setNotice('');
    try {
      const response = await fetch(`/api/performance/workplans/${plan.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportUpdate: true, reportJson: planDrafts[plan.id] || {} }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this workplan report.');
      setNotice('Work completed, actual achievements and evidence saved.'); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save this workplan report.'); }
    finally { setBusyId(''); }
  };
  const attachDocuments = async (kind: 'plan' | 'target', id: string, files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files);
    try {
      const attachments = await Promise.all(picked.map(file => new Promise<{ name: string; type: string; size: number; dataUrl: string }>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, dataUrl: String(reader.result || '') });
        reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
        reader.readAsDataURL(file);
      })));
      const setter = kind === 'plan' ? setPlanDrafts : setDrafts;
      setter(previous => ({ ...previous, [id]: { ...previous[id], supportingDocuments: [...(previous[id]?.supportingDocuments || (previous[id]?.supportingDocument ? [previous[id].supportingDocument] : [])), ...attachments] } }));
      setNotice(`${attachments.length} supporting document${attachments.length === 1 ? '' : 's'} attached. Save the report to keep them.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not read the selected supporting documents.'); }
  };
  const fields = ['Actual Achievement', 'Achievement Percentage', 'Challenges', 'Corrective Actions', 'Supporting Evidence', 'Appraisee Comments'];
  const hasEvidence = (row: Record<string, any>) => Boolean(String(row.supportingEvidence || '').trim() || row.supportingDocument?.dataUrl || row.supportingDocuments?.some((file: any) => file?.dataUrl));
  const completePlanReport = plans.some(plan => {
    const row = planDrafts[plan.id] || {};
    return Boolean(String(row.completedActivities || '').trim() && String(row.actualAchievements || '').trim() && String(row.challenges || '').trim() && String(row.correctiveActions || '').trim() && hasEvidence(row));
  });
  const completeTargetReport = targets.some(target => {
    const row = drafts[target.id] || {};
    return Boolean(String(row.actualAchievement || '').trim() && String(row.achievementPercentage ?? '').trim() && String(row.challenges || '').trim() && String(row.correctiveActions || '').trim() && String(row.appraiseeComments || '').trim() && hasEvidence(row));
  });
  if (!plans.length && !targets.length && !planningApproved) return <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">Save an individual target first. Your supervisor is notified when it is saved.</div>;
  return <div className="space-y-5">
    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><h3 className="font-semibold text-blue-900">Performance Monitoring &amp; Reporting</h3><p className="mt-1 text-sm text-blue-800">Record actual results, challenges, corrective actions and supporting evidence against your approved quarterly targets.</p></div>
    {notice && <p role="status" className="rounded-lg bg-purple-50 px-4 py-3 text-sm text-purple-800">{notice}</p>}
    {!plans.length && !targets.length ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">No approved workplans or quarterly targets are available yet. Complete Performance Planning and get your workplan approved first.</div> : <>
    {plans.map(plan => <article key={plan.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"><div><h4 className="font-semibold text-gray-900">{plan.title || plan.objective}</h4><p className="mt-1 text-xs text-gray-500">{plan.objective}</p></div><div className="mt-4 grid gap-3 sm:grid-cols-2">{['Completed Activities', 'Actual Achievements', 'Challenges', 'Corrective Actions', 'Supporting Evidence'].map(label => { const key = label.replace(/\s+(.)/g, (_, c) => c.toUpperCase()).replace(/^(.)/, c => c.toLowerCase()); return <label key={key} className="text-xs font-medium text-gray-600">{label}<textarea rows={2} value={planDrafts[plan.id]?.[key] || ''} onChange={e => setPlanDrafts(p => ({ ...p, [plan.id]: { ...p[plan.id], [key]: e.target.value } }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>; })}</div><label className="mt-4 block text-xs font-medium text-gray-600">Supporting documents (any file type; select multiple)<input type="file" accept="*/*" multiple onChange={e => void attachDocuments('plan', plan.id, e.target.files)} className="mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm" />{(planDrafts[plan.id]?.supportingDocuments || (planDrafts[plan.id]?.supportingDocument ? [planDrafts[plan.id].supportingDocument] : [])).map((file: any, index: number) => <div key={`${file.name}-${index}`} className="mt-2 flex items-center gap-3 text-sm"><a href={file.dataUrl} download={file.name} className="font-medium text-purple-700">Download {file.name}</a><button type="button" onClick={() => setPlanDrafts(p => ({ ...p, [plan.id]: { ...p[plan.id], supportingDocuments: (p[plan.id]?.supportingDocuments || []).filter((_: any, i: number) => i !== index) } }))} className="text-xs text-red-600">Remove</button></div>)}</label><div className="mt-4 flex justify-end"><button disabled={busyId === plan.id} onClick={() => void savePlan(plan)} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyId === plan.id ? 'Saving…' : 'Save workplan report'}</button></div></article>)}
    {targets.map(target => <article key={target.id} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap justify-between gap-2"><div><h4 className="font-semibold text-gray-900">{target.title}</h4><p className="mt-1 text-xs text-gray-500">{target.quarter} {target.year} · Target: {target.target}</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{target.progress || 0}% recorded</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{fields.map(label => { const key = label.replace(/\s+(.)/g, (_, c) => c.toUpperCase()).replace(/^(.)/, c => c.toLowerCase()); const value = drafts[target.id]?.[key] || ''; return <label key={key} className="text-xs font-medium text-gray-600">{label}{key === 'achievementPercentage' ? <input type="number" min="0" max="100" value={value} onChange={e => setDrafts(p => ({ ...p, [target.id]: { ...p[target.id], [key]: e.target.value } }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/> : <textarea rows={key === 'actualAchievement' ? 3 : 2} value={value} onChange={e => setDrafts(p => ({ ...p, [target.id]: { ...p[target.id], [key]: e.target.value } }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"/>}</label>; })}</div>
      <label className="mt-4 block text-xs font-medium text-gray-600">Supporting documents (any file type; select multiple)<input type="file" accept="*/*" multiple onChange={e => void attachDocuments('target', target.id, e.target.files)} className="mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm" />{(drafts[target.id]?.supportingDocuments || (drafts[target.id]?.supportingDocument ? [drafts[target.id].supportingDocument] : [])).map((file: any, index: number) => <div key={`${file.name}-${index}`} className="mt-2 flex items-center gap-3 text-sm"><a href={file.dataUrl} download={file.name} className="font-medium text-purple-700">Download {file.name}</a><button type="button" onClick={() => setDrafts(p => ({ ...p, [target.id]: { ...p[target.id], supportingDocuments: (p[target.id]?.supportingDocuments || []).filter((_: any, i: number) => i !== index) } }))} className="text-xs text-red-600">Remove</button></div>)}</label>
      <div className="mt-4 flex justify-end"><button disabled={busyId === target.id} onClick={() => void save(target)} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busyId === target.id ? 'Saving…' : 'Save report'}</button></div>
    </article>)}
    </>}
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">{!completePlanReport && !completeTargetReport && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Complete and save a workplan or quarterly report, including actual achievements, challenges, corrective actions and supporting evidence, before submitting.</p>}<PerformanceSubmissionControl stage="report" reportReady={completePlanReport || completeTargetReport}/></div>
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="font-semibold text-gray-900">Supervisor visibility</h3><p className="mt-1 text-sm text-gray-500">Saved results are visible to your supervisor. There is no separate submission step.</p></div>
  </div>;
}
