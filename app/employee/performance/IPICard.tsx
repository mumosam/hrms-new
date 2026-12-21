'use client';
import { useEffect, useState } from 'react';

export interface IPIType {
  id: string; employeeId: string; workPlanTaskId: string; taskTitle: string;
  indicatorName: string; target: string; measurementCriteria: string; expectedPerformance: string;
  ratingScale: string; supervisorRating?: number; supervisorComment?: string; progress: number;
  detailsJson?: string | Record<string, string>;
}
interface Props { ipi: IPIType; index: number; onUpdate?: (updated: IPIType) => boolean | void | Promise<boolean | void> }
function readDetails(ipi: IPIType) { try { return typeof ipi.detailsJson === 'string' ? JSON.parse(ipi.detailsJson || '{}') : ipi.detailsJson || {}; } catch { return {}; } }

export default function IPICard({ ipi, onUpdate }: Props) {
  const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<IPIType>({ ...ipi }); const [status, setStatus] = useState('Not Started');
  useEffect(() => { if (!editing) { setForm({ ...ipi }); setStatus(readDetails(ipi).Status || 'Not Started'); } }, [ipi, editing]);
  const save = async () => { setSaving(true); try { const result = await onUpdate?.({ ...form, detailsJson: { ...readDetails(form), Status: status } }); if (result !== false) setEditing(false); } finally { setSaving(false); } };
  return <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    {editing ? <>
      <h4 className="mb-3 text-sm font-semibold text-gray-900">Edit individual performance indicator</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-gray-600">Indicator name<input value={form.indicatorName} onChange={e => setForm(f => ({ ...f, indicatorName: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Linked workplan activity<input value={form.taskTitle} onChange={e => setForm(f => ({ ...f, taskTitle: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Target<input value={form.target} onChange={e => setForm(f => ({ ...f, target: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Indicator description<textarea rows={2} value={form.expectedPerformance} onChange={e => setForm(f => ({ ...f, expectedPerformance: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Measurement criteria<input value={form.measurementCriteria} onChange={e => setForm(f => ({ ...f, measurementCriteria: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Progress (%)<input type="number" min="0" max="100" value={form.progress} onChange={e => setForm(f => ({ ...f, progress: Math.max(0, Math.min(100, Number(e.target.value))) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Status<select value={status} onChange={e => setStatus(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label>
      </div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600">Cancel</button><button type="button" disabled={saving} onClick={() => void save()} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
    </> : <>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-indigo-700">Linked activity: {ipi.taskTitle || '—'}</p><h4 className="mt-1 text-sm font-semibold text-gray-800">{ipi.indicatorName}</h4></div><button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700">Edit</button></div>
      <dl className="mt-3 grid gap-2 rounded-lg bg-gray-50 p-3 text-xs sm:grid-cols-2"><div><dt className="text-gray-500">Target</dt><dd>{ipi.target || '—'}</dd></div><div><dt className="text-gray-500">Description</dt><dd>{ipi.expectedPerformance || '—'}</dd></div><div><dt className="text-gray-500">Measurement</dt><dd>{ipi.measurementCriteria || '—'}</dd></div><div><dt className="text-gray-500">Status</dt><dd>{readDetails(ipi).Status || `${ipi.progress || 0}% progress`}</dd></div><div><dt className="text-gray-500">Progress</dt><dd>{ipi.progress || 0}%</dd></div>{readDetails(ipi)['Quarterly Target'] && <div><dt className="text-gray-500">Quarterly target</dt><dd>{readDetails(ipi)['Quarterly Target']}</dd></div>}{readDetails(ipi)['Verification Method'] && <div><dt className="text-gray-500">Verification method</dt><dd>{readDetails(ipi)['Verification Method']}</dd></div>}{ipi.supervisorRating !== undefined && <div><dt className="text-gray-500">Supervisor rating</dt><dd>{ipi.supervisorRating}/5 {ipi.supervisorComment || ''}</dd></div>}</dl>
    </>}
  </section>;
}
