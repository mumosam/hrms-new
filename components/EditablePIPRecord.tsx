'use client';
import { useEffect, useState } from 'react';

type PIPRecord = {
  id: string; appraisalPeriod?: string; status?: string; startDate?: string; endDate?: string;
  duration?: string; improvementAreas?: string[]; actionPlan?: string;
  supervisor?: string; detailsJson?: string | Record<string, string>;
};

function readDetails(pip: PIPRecord): Record<string, string> {
  try {
    const parsed = typeof pip.detailsJson === 'string' ? JSON.parse(pip.detailsJson || '{}') : pip.detailsJson || {};
    const details = Object.fromEntries(Object.entries(parsed).filter(([key]) => !['success criteria', 'final outcome'].includes(key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_-]/g, ' ').trim()))) as Record<string, string>;
    for (const field of ['Identified Performance Gap', 'Related Workplan Activity', 'Related KPI/IPI', 'Expected Performance', 'Current Performance', 'Root Cause', 'Improvement Objectives', 'Corrective Actions', 'Support/Training Required', 'Responsible Officer', 'Review Date']) details[field] = details[field] || '';
    return details;
  }
  catch { return {}; }
}

export default function EditablePIPRecord({ pip, onSaved }: { pip: PIPRecord; onSaved: (record: PIPRecord) => void }) {
  const [editing, setEditing] = useState(false); const [saving, setSaving] = useState(false); const [submitting, setSubmitting] = useState(false); const [error, setError] = useState('');
  const [form, setForm] = useState<PIPRecord>({ ...pip }); const [details, setDetails] = useState<Record<string, string>>(readDetails(pip));
  useEffect(() => { if (!editing) { setForm({ ...pip }); setDetails(readDetails(pip)); } }, [pip, editing]);
  const save = async () => {
    setSaving(true); setError('');
    try {
      const improvementAreas = Array.isArray(form.improvementAreas) ? form.improvementAreas : String(form.improvementAreas || '').split('\n').map(value => value.trim()).filter(Boolean);
      const response = await fetch(`/api/performance/pips/${pip.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, improvementAreas, detailsJson: details }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save PIP changes.');
      onSaved({ ...pip, ...result }); setEditing(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save PIP changes.'); }
    finally { setSaving(false); }
  };
  const submitToHod = async () => {
    setSubmitting(true); setError('');
    try {
      const response = await fetch(`/api/performance/pips/${pip.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, improvementAreas: form.improvementAreas, detailsJson: details, submitToHod: true }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not submit this PIP to your HOD.');
      onSaved({ ...pip, ...result }); setEditing(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit this PIP to your HOD.'); }
    finally { setSubmitting(false); }
  };
  return editing ? <section className="rounded-xl border border-purple-200 bg-white p-4">
    <h4 className="font-semibold text-gray-900">Edit performance improvement plan</h4>
    {error && <p role="alert" className="mt-2 rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="text-xs font-medium text-gray-600">Appraisal period<input value={form.appraisalPeriod || ''} onChange={e => setForm(f => ({ ...f, appraisalPeriod: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">Status<select value={form.status || 'Active'} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"><option>Active</option><option>Successful</option><option>Extended</option><option>Terminated</option></select></label>
      <label className="text-xs font-medium text-gray-600">Start date<input type="date" value={String(form.startDate || '').slice(0, 10)} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">End date<input type="date" value={String(form.endDate || '').slice(0, 10)} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">Duration<select value={form.duration || '90 days'} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"><option>30 days</option><option>60 days</option><option>90 days</option></select></label>
      <label className="text-xs font-medium text-gray-600">Improvement areas<textarea rows={3} value={Array.isArray(form.improvementAreas) ? form.improvementAreas.join('\n') : String(form.improvementAreas || '')} onChange={e => setForm(f => ({ ...f, improvementAreas: e.target.value.split('\n') }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">Action plan<textarea rows={3} value={form.actionPlan || ''} onChange={e => setForm(f => ({ ...f, actionPlan: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">Success metrics<textarea rows={3} value={form.successMetrics || ''} onChange={e => setForm(f => ({ ...f, successMetrics: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      <label className="text-xs font-medium text-gray-600">Supervisor<input value={form.supervisor || ''} onChange={e => setForm(f => ({ ...f, supervisor: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /></label>
      {Object.entries(details).map(([key, value]) => <label key={key} className="text-xs font-medium text-gray-600">{key}{key === 'Review Date' ? <input type="date" value={value || ''} onChange={e => setDetails(previous => ({ ...previous, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" /> : <textarea rows={2} value={value || ''} onChange={e => setDetails(previous => ({ ...previous, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm" />}</label>)}
    </div>
    <div className="mt-4 flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setEditing(false)} className="rounded-lg border px-4 py-2 text-sm text-gray-600">Cancel</button><button type="button" disabled={saving || submitting} onClick={() => void save()} className="rounded-lg border px-4 py-2 text-sm font-semibold text-purple-700 disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>{['RequestedFromApplicant', 'ReviewRequested'].includes(pip.status || '') && <button type="button" disabled={saving || submitting} onClick={() => void submitToHod()} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{submitting ? 'Submitting…' : 'Submit to HOD'}</button>}</div>
  </section> : <section className="rounded-xl border border-gray-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold text-gray-900">{pip.appraisalPeriod || 'Performance improvement plan'}</h4><p className="mt-1 text-sm text-gray-600">{pip.status || 'Active'} · {pip.startDate ? new Date(pip.startDate).toLocaleDateString() : '—'} – {pip.endDate ? new Date(pip.endDate).toLocaleDateString() : '—'}</p></div><div className="flex gap-2">{pip.status !== 'SubmittedToHOD' && <button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700">Edit</button>}{['RequestedFromApplicant', 'ReviewRequested'].includes(pip.status || '') && <button type="button" disabled={submitting} onClick={() => void submitToHod()} className="rounded-lg bg-purple-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">{submitting ? 'Submitting…' : 'Submit to HOD'}</button>}</div></div>
    {pip.status === 'ReviewRequested' && readDetails(pip)['HOD Review Comment'] && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">HOD review requested: {readDetails(pip)['HOD Review Comment']}</p>}
    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p><strong>Duration:</strong> {pip.duration || '—'}</p><p><strong>Supervisor:</strong> {pip.supervisor || '—'}</p><p><strong>Improvement areas:</strong> {Array.isArray(pip.improvementAreas) ? pip.improvementAreas.join(', ') : '—'}</p><p><strong>Action plan:</strong> {pip.actionPlan || '—'}</p>{Object.entries(readDetails(pip)).map(([key, value]) => <p key={key}><strong>{key}:</strong> {value || '—'}</p>)}</div>
  </section>;
}
