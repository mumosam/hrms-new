'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

type Objective = {
  id: string;
  dept: string;
  title: string;
  description: string;
  quarter: string;
  expectedOutcomes: string;
  deadline: string;
  priority: string;
  measurableObjectives: string;
  status: string;
  parentId?: string | null;
};

const currentFinancialYear = () => {
  const now = new Date();
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
};

const blank = (dept = ''): Omit<Objective, 'id'> => ({
  dept,
  title: '',
  description: '',
  quarter: currentFinancialYear(),
  expectedOutcomes: '',
  deadline: '',
  priority: 'Medium',
  measurableObjectives: '',
  status: 'Active',
});

export default function DepartmentObjectivesPanel({ mode, scope = 'own' }: { mode: 'manage' | 'view' | 'cascade'; scope?: 'own' | 'all' }) {
  const [rows, setRows] = useState<Objective[]>([]);
  const [parents, setParents] = useState<Objective[]>([]);
  const [parentId, setParentId] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [form, setForm] = useState(blank());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const managing = mode === 'manage';

  const load = useCallback(async () => {
    setError('');
    if (mode === 'cascade') {
      const response = await fetch('/api/performance/department-targets?cascade=1');
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error || 'Could not load departmental objectives.');
      setParents(Array.isArray(data.parents) ? data.parents : []);
      setRows(Array.isArray(data.children) ? data.children : []);
      return;
    }
    const objectiveResponse = await fetch(managing || scope === 'all' ? '/api/performance/department-targets?all=1' : '/api/performance/department-targets');
    const objectiveData = await objectiveResponse.json().catch(() => []);
    if (!objectiveResponse.ok) throw new Error(objectiveData?.error || 'Could not load departmental objectives.');
    setRows(Array.isArray(objectiveData) ? objectiveData : []);
  }, [managing, scope, mode]);

  useEffect(() => {
    void load().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load departmental objectives.'));
  }, [load]);

  const visible = useMemo(() => rows.filter(row => departmentFilter === 'All' || row.dept === departmentFilter), [rows, departmentFilter]);
  const years = Array.from(new Set([currentFinancialYear(), ...rows.map(row => row.quarter).filter(Boolean)]));

  const save = async () => {
    if (!form.title.trim() || !form.description.trim() || !form.deadline || !form.quarter) {
      setNotice('Financial year, objective, description and deadline are required.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/performance/department-targets', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, dept: '', id: editingId || undefined, title: form.title.trim(), description: form.description.trim(), status: 'Active' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save the departmental objective.');
      setOpen(false);
      setEditingId(null);
      setForm(blank(form.dept));
      setNotice(editingId ? 'Departmental objective updated and kept active.' : 'Departmental objective created and set to Active.');
      await load();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Could not save the departmental objective.');
    } finally {
      setBusy(false);
    }
  };

  const activate = async (row: Objective) => {
    const response = await fetch('/api/performance/department-targets', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: row.id, status: 'Active' }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setNotice(result.error || 'Could not activate the objective.'); return; }
    setNotice(`${row.title} is now active.`);
    await load();
  };

  const remove = async (row: Objective) => {
    if (!window.confirm(`Delete the objective “${row.title}”?`)) return;
    const response = await fetch(`/api/performance/department-targets?id=${encodeURIComponent(row.id)}`, { method: 'DELETE' });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { setNotice(result.error || 'Could not delete the objective.'); return; }
    setRows(current => current.filter(item => item.id !== row.id));
    setNotice('Departmental objective deleted.');
  };

  const split = async () => {
    if (!parentId || !form.title.trim() || !form.description.trim()) { setNotice('Select the Head of Secretariat objective, then enter the smaller objective and its description.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/performance/department-targets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ parentId, title: form.title.trim(), description: form.description.trim(), measurableObjectives: form.measurableObjectives }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not save the smaller departmental objective.');
      setForm(blank()); setNotice('Smaller departmental objective saved for employees and interns in your department.');
      await load();
    } catch (cause) { setNotice(cause instanceof Error ? cause.message : 'Could not save the smaller departmental objective.'); }
    finally { setBusy(false); }
  };

  if (mode === 'cascade') return <div className="space-y-4 bg-white p-3">
    <table className="w-full border-collapse text-sm"><tbody>
      <tr><th className="w-56 border border-gray-300 bg-gray-100 px-3 py-2 text-left">Department objective from HOS</th><td className="border border-gray-300 px-3 py-2"><select value={parentId} onChange={event => setParentId(event.target.value)} className="w-full rounded border bg-white px-2 py-1"><option value="">Select</option>{parents.map(parent => <option key={parent.id} value={parent.id}>{parent.dept ? `${parent.dept} — ${parent.title}` : parent.title}</option>)}</select></td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Smaller departmental objective</th><td className="border border-gray-300 px-3 py-2"><input value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} className="w-full rounded border px-2 py-1" /></td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Description</th><td className="border border-gray-300 px-3 py-2"><textarea rows={2} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} className="w-full rounded border px-2 py-1" /></td></tr>
    </tbody></table>
    <button type="button" disabled={busy} onClick={() => void split()} className="rounded bg-[#801b70] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button>
    {error && <p className="text-sm text-red-700">{error}</p>}
    {notice && <p className="text-sm text-[#801b70]">{notice}</p>}
    <table className="w-full border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['No', 'HOS objective', 'Departmental objective for staff', 'Description'].map(label => <th key={label} className="border border-gray-300 px-2 py-2">{label}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={row.id}><td className="border border-gray-300 px-2 py-2">{index + 1}</td><td className="border border-gray-300 px-2 py-2">{parents.find(parent => parent.id === row.parentId)?.title || ''}</td><td className="border border-gray-300 px-2 py-2">{row.title}</td><td className="border border-gray-300 px-2 py-2">{row.description}</td></tr>)}</tbody>
    </table>
  </div>;

  return <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">Department Objectives</h3>
        <p className="mt-1 text-sm text-gray-500">{managing ? 'Create active objectives for the organisation. Heads of department choose the ones that fit their work.' : 'Active departmental objectives published by the Head of Secretariat. Staff link their individual targets to these objectives.'}</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        {!managing && <label className="text-xs font-medium text-gray-600">Department
          <select value={departmentFilter} onChange={event => setDepartmentFilter(event.target.value)} className="mt-1 block rounded-lg border bg-white px-3 py-2 text-sm">
            <option value="All">All departments</option>
            {Array.from(new Set(rows.map(row => row.dept).filter(Boolean))).map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        {managing && <button type="button" onClick={() => { setEditingId(null); setForm(blank()); setOpen(true); }} className="rounded-lg bg-[#801b70] px-4 py-2 text-sm font-semibold text-white">Add Department Objective</button>}
      </div>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-purple-50 p-3 text-sm text-purple-800">{notice}</p>}
    {managing && open && <section className="rounded-xl border bg-gray-50 p-4">
      <h4 className="font-semibold text-gray-800">{editingId ? 'Edit departmental objective' : 'New departmental objective'}</h4>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-xs font-medium text-gray-600">Financial year
          <select value={form.quarter} onChange={event => setForm(current => ({ ...current, quarter: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm">
            {years.map(year => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-gray-600 md:col-span-2">Departmental objective
          <input value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" placeholder="Objective cascaded to the department" />
        </label>
        <label className="text-xs font-medium text-gray-600 md:col-span-2">Description
          <textarea rows={2} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-gray-600">Performance indicators
          <textarea rows={2} value={form.measurableObjectives} onChange={event => setForm(current => ({ ...current, measurableObjectives: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-gray-600">Expected outcomes
          <textarea rows={2} value={form.expectedOutcomes} onChange={event => setForm(current => ({ ...current, expectedOutcomes: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-gray-600">Deadline
          <input type="date" value={String(form.deadline).slice(0, 10)} onChange={event => setForm(current => ({ ...current, deadline: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm" />
        </label>
        <label className="text-xs font-medium text-gray-600">Priority
          <select value={form.priority} onChange={event => setForm(current => ({ ...current, priority: event.target.value }))} className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm">
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs text-gray-500">Saved objectives are Active for every department. A head of department selects the ones that apply.</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => { setOpen(false); setEditingId(null); }} className="rounded-lg border bg-white px-4 py-2 text-sm">Cancel</button>
        <button type="button" disabled={busy} onClick={() => void save()} className="rounded-lg bg-[#801b70] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save active objective'}</button>
      </div>
    </section>}
    <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[980px] border-collapse text-left text-sm">
        <thead className="bg-[#801b70] text-white"><tr>{[...(managing ? [] : ['Department']), 'Financial Year', 'Departmental Objective', 'Performance Indicators', 'Expected Outcomes', 'Deadline', 'Status', ...(managing ? ['Actions'] : [])].map(label => <th key={label} className="px-3 py-2 font-semibold">{label}</th>)}</tr></thead>
        <tbody>
          {!visible.length && <tr><td colSpan={7} className="px-3 py-8 text-center text-gray-500">{managing ? 'No departmental objectives yet.' : 'No active departmental objectives have been published yet.'}</td></tr>}
          {visible.map(row => <tr key={row.id} className="border-b align-top">
            {!managing && <td className="px-3 py-3 font-medium">{row.dept || 'All departments'}</td>}
            <td className="px-3 py-3">{row.quarter}</td>
            <td className="px-3 py-3">{row.title}<p className="mt-1 text-xs text-gray-500">{row.description}</p></td>
            <td className="px-3 py-3">{row.measurableObjectives || '—'}</td>
            <td className="px-3 py-3">{row.expectedOutcomes || '—'}</td>
            <td className="px-3 py-3">{row.deadline ? String(row.deadline).slice(0, 10) : '—'}</td>
            <td className="px-3 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${row.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{row.status}</span></td>
            {managing && <td className="px-3 py-3"><div className="flex gap-2">{row.status !== 'Active' && <button type="button" onClick={() => void activate(row)} className="rounded border px-2 py-1 text-xs text-green-700">Set active</button>}<button type="button" onClick={() => { setForm({ ...row, deadline: String(row.deadline).slice(0, 10) }); setEditingId(row.id); setOpen(true); }} className="rounded border px-2 py-1 text-xs text-purple-700">Edit</button><button type="button" onClick={() => void remove(row)} className="rounded border px-2 py-1 text-xs text-red-700">Delete</button></div></td>}
          </tr>)}
        </tbody>
      </table>
    </div>
  </div>;
}
