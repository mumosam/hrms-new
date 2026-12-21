'use client';
import { useEffect, useState } from 'react';
import { formatDateOnly } from '../../../lib/dateOnly';

export interface WorkPlanTask {
  id: string; title: string; objective: string; expectedOutput: string; startDate: string; endDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed'; remarks: string;
  weeklyProgress: { week: number; progress: number; notes: string }[];
}

export interface WorkPlan {
  id: string; employeeId: string; objective: string; target: string; progress: number; dueDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed'; linkedTargetId: string; tasks: WorkPlanTask[] | string;
  keyResultArea?: string; specificActivities?: string; expectedOutputs?: string; expectedOutcomes?: string;
  performanceIndicators?: string; annualTargets?: string; weight?: number | null; startDate?: string | null;
  supervisor?: string | null; requiredResources?: string | null;
}

interface WorkPlanCardProps { plan: WorkPlan; deptTargetTitle?: string; onUpdate?: (updated: WorkPlan) => boolean | void | Promise<boolean | void> }
const fields = [
  ['objective', 'Organizational Objective'], ['keyResultArea', 'Key Responsibility'],
  ['specificActivities', 'Specific Activities'], ['expectedOutcomes', 'Expected Outcomes'],
  ['performanceIndicators', 'Performance Indicators'], ['annualTargets', 'Annual Targets'],
  ['startDate', 'Start Date'], ['dueDate', 'Due Date'], ['requiredResources', 'Required Resources'],
] as const;

export default function WorkPlanCard({ plan, deptTargetTitle, onUpdate }: WorkPlanCardProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<WorkPlan>({ ...plan });
  useEffect(() => { if (!editing) setForm({ ...plan }); }, [plan, editing]);
  const save = async () => {
    setSaving(true);
    try { const result = await onUpdate?.({ ...form, target: form.annualTargets || form.target }); if (result !== false) setEditing(false); }
    finally { setSaving(false); }
  };

  return <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
    {editing ? <>
      <h4 className="mb-3 text-sm font-semibold text-gray-900">Edit work plan</h4>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(([key, label]) => <label key={key} className="text-xs font-medium text-gray-600">{label}
          {key === 'startDate' || key === 'dueDate' ? <input type="date" value={String(form[key] || '').slice(0, 10)} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" /> : <textarea rows={2} value={String(form[key] || '')} onChange={e => setForm(current => ({ ...current, [key]: e.target.value, ...(key === 'annualTargets' ? { target: e.target.value } : {}) }))} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" />}
        </label>)}
        <label className="text-xs font-medium text-gray-600">Status<select value={form.status || 'Not Started'} onChange={e => setForm(current => ({ ...current, status: e.target.value as WorkPlan['status'] }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label>
        <label className="text-xs font-medium text-gray-600">Supervisor<input readOnly value={form.supervisor || ''} className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm" /></label>
      </div>
      <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => { setForm({ ...plan }); setEditing(false); }} className="rounded-lg border px-4 py-2 text-sm text-gray-600">Cancel</button><button type="button" disabled={saving} onClick={() => void save()} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
    </> : <>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="text-sm font-semibold text-gray-900">{plan.objective}</h4>{deptTargetTitle && <p className="mt-1 text-xs text-purple-700">Linked to: {deptTargetTitle}</p>}</div><button type="button" onClick={() => setEditing(true)} className="rounded-lg border border-purple-200 px-3 py-1.5 text-sm font-medium text-purple-700">Edit</button></div>
      <dl className="mt-3 grid gap-3 rounded-lg bg-gray-50 p-3 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray-500">Key responsibility</dt><dd>{plan.keyResultArea || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Specific activities</dt><dd>{plan.specificActivities || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Expected outcomes</dt><dd>{plan.expectedOutcomes || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Performance indicators</dt><dd>{plan.performanceIndicators || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Annual targets</dt><dd>{plan.annualTargets || plan.target || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Start date</dt><dd>{plan.startDate ? formatDateOnly(plan.startDate) : '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Due date</dt><dd>{plan.dueDate ? formatDateOnly(plan.dueDate) : '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Supervisor</dt><dd>{plan.supervisor || '—'}</dd></div>
        <div><dt className="text-xs text-gray-500">Required resources</dt><dd>{plan.requiredResources || '—'}</dd></div>
      </dl>
    </>}
  </section>;
}
