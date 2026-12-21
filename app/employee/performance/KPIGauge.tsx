'use client';
import { useEffect, useState } from 'react';

export interface KPIType {
  id: string; employeeId: string; title: string; description: string; targetValue: string;
  measurementMethod: string; frequency: 'Monthly' | 'Quarterly' | 'Annual';
  performanceScore: number; targetDeadline: string; progress: number; linkedWorkPlanId?: string;
  detailsJson?: string | Record<string, string>;
}
interface Props { kpi: KPIType; index: number; onUpdate?: (updated: KPIType) => boolean | void | Promise<boolean | void> }

function readDetails(kpi: KPIType) { try { return typeof kpi.detailsJson === 'string' ? JSON.parse(kpi.detailsJson || '{}') : kpi.detailsJson || {}; } catch { return {}; } }
export default function KPIGauge({ kpi, index: _index, onUpdate }: Props) {
  const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<KPIType>({ ...kpi }); const [status, setStatus] = useState('Not Started');
  useEffect(() => { if (!editing) { setForm({ ...kpi }); setStatus(readDetails(kpi)['Performance Status'] || readDetails(kpi).Status || 'Not Started'); } }, [kpi, editing]);
  const save = async () => { setSaving(true); try { const result = await onUpdate?.({ ...form, detailsJson: { ...readDetails(form), 'Performance Status': status } }); if (result !== false) setEditing(false); } finally { setSaving(false); } };
  return <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    {editing ? <>
      <h4 className="mb-3 text-sm font-semibold text-gray-900">Edit KPI</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-gray-600">KPI name<input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Description<textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Target value<input value={form.targetValue} onChange={e => setForm(f => ({ ...f, targetValue: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Measurement method<input value={form.measurementMethod} onChange={e => setForm(f => ({ ...f, measurementMethod: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Progress (%)<input type="number" min="0" max="100" value={form.progress} onChange={e => setForm(f => ({ ...f, progress: Math.max(0, Math.min(100, Number(e.target.value))) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Performance score<input type="number" min="0" max="5" step="0.1" value={form.performanceScore} onChange={e => setForm(f => ({ ...f, performanceScore: Number(e.target.value) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Frequency<select value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value as KPIType['frequency'] }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"><option>Monthly</option><option>Quarterly</option><option>Annual</option></select></label>
        <label className="text-xs font-medium text-gray-600">Target deadline<input type="date" value={String(form.targetDeadline || '').slice(0, 10)} onChange={e => setForm(f => ({ ...f, targetDeadline: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /></label>
        <label className="text-xs font-medium text-gray-600">Status<select value={status} onChange={e => setStatus(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label>
      </div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600">Cancel</button><button type="button" disabled={saving} onClick={() => void save()} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
    </> : <>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-sm font-semibold text-gray-900">{kpi.title}</h4><p className="mt-1 text-xs text-gray-600">{kpi.description || '—'}</p></div><button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700">Edit</button></div>
      <dl className="mt-3 grid gap-3 rounded-lg bg-gray-50 p-3 text-xs sm:grid-cols-2"><div><dt className="text-gray-500">Target value</dt><dd>{kpi.targetValue || '—'}</dd></div><div><dt className="text-gray-500">Measurement method</dt><dd>{kpi.measurementMethod || '—'}</dd></div><div><dt className="text-gray-500">Progress</dt><dd>{kpi.progress || 0}%</dd></div><div><dt className="text-gray-500">Status</dt><dd>{readDetails(kpi)['Performance Status'] || readDetails(kpi).Status || 'Not Started'}</dd></div><div><dt className="text-gray-500">Frequency</dt><dd>{kpi.frequency}</dd></div><div><dt className="text-gray-500">Deadline</dt><dd>{kpi.targetDeadline ? new Date(kpi.targetDeadline).toLocaleDateString() : '—'}</dd></div><div><dt className="text-gray-500">Performance score</dt><dd>{kpi.performanceScore || 0}/5</dd></div></dl>
    </>}
  </section>;
}
