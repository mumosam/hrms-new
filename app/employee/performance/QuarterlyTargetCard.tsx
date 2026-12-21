'use client';
import { useEffect, useState } from 'react';

export interface QuarterlyTargetType {
  id: string; employeeId: string; quarter: string; year: number; title: string;
  kpiMeasurement: string; expectedOutcome: string; completionTimeline: string; weight?: number;
  progress: number; linkedWorkPlanId?: string; linkedDeptTargetId?: string;
  supervisorComments?: string; status: 'Not Started' | 'In Progress' | 'Completed';
}
interface Props { target: QuarterlyTargetType; index: number; workPlanTitle?: string; onUpdate?: (updated: QuarterlyTargetType) => boolean | void | Promise<boolean | void> }

export default function QuarterlyTargetCard({ target, workPlanTitle, onUpdate }: Props) {
  const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<QuarterlyTargetType>({ ...target });
  useEffect(() => { if (!editing) setForm({ ...target }); }, [target, editing]);
  const save = async () => { setSaving(true); try { const result = await onUpdate?.(form); if (result !== false) setEditing(false); } finally { setSaving(false); } };
  return <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    {editing ? <>
      <h4 className="mb-3 text-sm font-semibold text-gray-900">Edit quarterly target</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-gray-600">Financial year<input type="number" value={form.year} onChange={e => setForm(f => ({ ...f, year: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Quarter<select value={form.quarter} onChange={e => setForm(f => ({ ...f, quarter: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">{['Q1','Q2','Q3','Q4'].map(q => <option key={q}>{q}</option>)}</select></label>
        <label className="text-xs font-medium text-gray-600">Target<input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Target measurement<input value={form.kpiMeasurement} onChange={e => setForm(f => ({ ...f, kpiMeasurement: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Expected output<textarea rows={2} value={form.expectedOutcome} onChange={e => setForm(f => ({ ...f, expectedOutcome: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Due date<input type="date" value={String(form.completionTimeline || '').slice(0, 10)} onChange={e => setForm(f => ({ ...f, completionTimeline: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Progress (%)<input type="number" min="0" max="100" value={form.progress} onChange={e => setForm(f => ({ ...f, progress: Math.max(0, Math.min(100, Number(e.target.value))) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Status<select value={form.status || 'Not Started'} onChange={e => setForm(f => ({ ...f, status: e.target.value as QuarterlyTargetType['status'] }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label>
      </div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600">Cancel</button><button type="button" disabled={saving} onClick={() => void save()} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
    </> : <>
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold text-purple-700">{target.quarter} {target.year}</p><h4 className="mt-1 text-sm font-semibold text-gray-800">{target.title}</h4>{workPlanTitle && <p className="mt-1 text-xs text-purple-600">Linked work plan: {workPlanTitle}</p>}</div><button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700">Edit</button></div>
      <dl className="mt-3 grid gap-2 rounded-lg bg-gray-50 p-3 text-xs sm:grid-cols-2"><div><dt className="text-gray-500">Target measurement</dt><dd>{target.kpiMeasurement || '—'}</dd></div><div><dt className="text-gray-500">Expected output</dt><dd>{target.expectedOutcome || '—'}</dd></div><div><dt className="text-gray-500">Status</dt><dd>{target.status || 'Not Started'}</dd></div><div><dt className="text-gray-500">Progress</dt><dd>{target.progress || 0}%</dd></div><div><dt className="text-gray-500">Due date</dt><dd>{target.completionTimeline ? new Date(target.completionTimeline).toLocaleDateString() : '—'}</dd></div>{target.supervisorComments && <div className="sm:col-span-2"><dt className="text-gray-500">Supervisor comments</dt><dd>{target.supervisorComments}</dd></div>}</dl>
    </>}
  </section>;
}
