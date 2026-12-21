'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';

type WorkPlan = { id: string; target?: string; title?: string; financialYear?: string | null; year?: number; dueDate?: string; status?: string };
type QuarterlyTarget = { id: string; employeeId: string; title: string; target: string; quarter: string; year: number; linkedWorkPlanId?: string | null; detailsJson?: string | null; status?: string; progress?: number };
type Assignment = { id: string; financialYear: string; assignment: string; assignedBy?: string | null; dateAssigned?: string | null; completionDate?: string | null; status?: string; detailsJson?: string | null; startDate?: string | null; endDate?: string | null };

const parseDetails = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
const dateInput = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const readResponse = async (response: Response) => {
  const text = await response.text();
  try { return text ? JSON.parse(text) : {}; } catch { return { error: `The server returned an invalid response (HTTP ${response.status}).` }; }
};

export default function QuarterlyActivitiesPanel() {
  const { user } = useAuth();
  const currentYear = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const [financialYear, setFinancialYear] = useState(currentYear);
  const [quarter, setQuarter] = useState('Q1');
  const [employee, setEmployee] = useState<any>(null);
  const [supervisor, setSupervisor] = useState('');
  const [plans, setPlans] = useState<WorkPlan[]>([]);
  const [quarterlyTargets, setQuarterlyTargets] = useState<QuarterlyTarget[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [results, setResults] = useState<Record<string, string>>({});
  const [editingResults, setEditingResults] = useState<Record<string, boolean>>({});
  const [assignmentText, setAssignmentText] = useState('');
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const [assignmentEditText, setAssignmentEditText] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [notice, setNotice] = useState('');

  const fiscalLabel = `${financialYear}/${financialYear + 1}`;
  const employeeId = employee?.id || user?.employeeId || user?.id || '';
  const fiscalYears = useMemo(() => Array.from({ length: 6 }, (_, index) => currentYear - 2 + index), [currentYear]);

  const load = useCallback(async () => {
    const [recordResponse, assignmentResponse] = await Promise.all([
      fetch('/api/performance/employee-detail'),
      fetch('/api/performance/additional-assignments'),
    ]);
    const record = recordResponse.ok ? await recordResponse.json() : null;
    const assignmentData = assignmentResponse.ok ? await assignmentResponse.json() : [];
    if (!record?.employee) throw new Error(record?.error || 'Could not load your performance records.');
    setEmployee(record.employee);
    setSupervisor(record.departmentHead?.name || record.employee.supervisorName || 'Not recorded');
    setPlans(Array.isArray(record.workPlans) ? record.workPlans : []);
    setQuarterlyTargets(Array.isArray(record.quarterlyTargets) ? record.quarterlyTargets : []);
    setAssignments(Array.isArray(assignmentData) ? assignmentData : []);
  }, []);

  useEffect(() => { void load().catch(error => setNotice(error instanceof Error ? error.message : 'Could not load quarterly activities.')); }, [load]);

  const annualTargets = useMemo(() => plans.filter(plan => (plan.financialYear || `${plan.year || financialYear}/${(plan.year || financialYear) + 1}`) === fiscalLabel), [plans, fiscalLabel, financialYear]);
  const selectedAssignments = useMemo(() => assignments.filter(item => {
    if (item.financialYear !== fiscalLabel) return false;
    const details = parseDetails(item.detailsJson);
    return !details.quarter || details.quarter === quarter;
  }), [assignments, fiscalLabel, quarter]);
  const existingQuarterRecord = (planId: string) => quarterlyTargets.find(item => item.linkedWorkPlanId === planId && item.year === financialYear && item.quarter === quarter);
  const achievedValue = (plan: WorkPlan) => {
    const key = `${plan.id}:${financialYear}:${quarter}`;
    const record = existingQuarterRecord(plan.id);
    return results[key] ?? parseDetails(record?.detailsJson).quarterlyResultAchieved ?? parseDetails(record?.detailsJson).actualAchievement ?? '';
  };

  const saveQuarterResult = async (plan: WorkPlan) => {
    if (!employeeId) { setNotice('Your employee record is not available.'); return; }
    const resultText = achievedValue(plan).trim();
    if (!resultText) { setNotice('Enter the quarterly result achieved before saving.'); return; }
    const key = `${plan.id}:${financialYear}:${quarter}`;
    const existing = existingQuarterRecord(plan.id);
    const body = {
      employeeId,
      title: plan.target || plan.title || 'Individual target',
      target: plan.target || plan.title || '',
      quarter,
      year: financialYear,
      linkedWorkPlanId: plan.id,
      status: 'In Progress',
      progress: 0,
      detailsJson: { financialYear: fiscalLabel, quarterlyResultAchieved: resultText },
    };
    setBusyKey(key); setNotice('');
    try {
      const response = await fetch(existing ? `/api/performance/quarterly/${existing.id}` : '/api/performance/quarterly', {
        method: existing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const payload = await readResponse(response);
      if (!response.ok) throw new Error(payload.error || 'Could not save the quarterly result.');
      setEditingResults(current => ({ ...current, [key]: false }));
      setNotice('Quarterly result saved.');
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the quarterly result.'); }
    finally { setBusyKey(''); }
  };

  const saveAssignment = async (id?: string) => {
    const text = (id ? assignmentEditText : assignmentText).trim();
    if (!text) { setNotice('Enter an additional assignment before saving.'); return; }
    if (!employeeId) { setNotice('Your employee record is not available.'); return; }
    const old = id ? assignments.find(item => item.id === id) : null;
    const body = {
      assignment: text,
      assignedBy: old?.assignedBy || user?.name || employee?.fullName || 'Self-reported',
      dateAssigned: old?.dateAssigned || old?.startDate || dateInput(),
      completionDate: old?.completionDate || old?.endDate || '',
      status: old?.status || 'In Progress',
      financialYear: fiscalLabel,
      detailsJson: { ...parseDetails(old?.detailsJson), quarter },
    };
    setBusyKey(id || 'new-assignment'); setNotice('');
    try {
      const response = await fetch(`/api/performance/additional-assignments${id ? `/${id}` : ''}`, {
        method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const payload = await readResponse(response);
      if (!response.ok) throw new Error(payload.error || 'Could not save the additional assignment.');
      setAssignmentText(''); setAssignmentEditText(''); setEditingAssignment(null); setNotice('Additional assignment saved.'); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the additional assignment.'); }
    finally { setBusyKey(''); }
  };

  const deleteAssignment = async (id: string) => {
    if (!window.confirm('Delete this quarterly additional assignment?')) return;
    const response = await fetch(`/api/performance/additional-assignments/${id}`, { method: 'DELETE' });
    const payload = await readResponse(response);
    if (!response.ok) { setNotice(payload.error || 'Could not delete the assignment.'); return; }
    setAssignments(items => items.filter(item => item.id !== id)); setNotice('Additional assignment deleted.');
  };

  const cell = 'border border-gray-300 px-3 py-2 align-top';
  const input = 'w-full min-w-40 rounded border border-gray-300 bg-white p-2 text-sm';

  return <div className="mt-6 space-y-5">
    <header className="rounded-xl border bg-white p-5 shadow-sm">
      <h2 className="text-center text-xl font-bold text-gray-900">INDIVIDUAL QUARTERLY TARGET ACHIEVEMENT</h2>
      <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-sm"><tbody>
        <tr><th className={`${cell} w-40 bg-gray-50 text-left`}>Vote:</th><td className={cell}>Uwezo Fund Oversight Board</td></tr>
        <tr><th className={`${cell} bg-gray-50 text-left`}>Head:</th><td className={cell}>{employee?.dept || user?.dept || 'Not recorded'}</td></tr>
        <tr><th className={`${cell} bg-gray-50 text-left`}>Sub-Head:</th><td className={cell}>{employee?.dutyStation || employee?.region || 'Not recorded'}</td></tr>
        <tr><th className={`${cell} bg-gray-50 text-left`}>Full Names:</th><td className={cell}>{employee?.fullName || user?.name || '—'}</td></tr>
        <tr><th className={`${cell} bg-gray-50 text-left`}>Financial Year:</th><td className={cell}><select value={financialYear} onChange={event => setFinancialYear(Number(event.target.value))} className={input}>{fiscalYears.map(year => <option key={year} value={year}>{year}/{year + 1}</option>)}</select></td></tr>
        <tr><th className={`${cell} bg-gray-50 text-left`}>Quarters:</th><td className={cell}><div className="flex flex-wrap gap-2">{['Q1', 'Q2', 'Q3', 'Q4'].map(item => <button key={item} type="button" onClick={() => setQuarter(item)} aria-pressed={quarter === item} className={`rounded border px-4 py-2 font-semibold ${quarter === item ? 'border-[#801b70] bg-[#801b70] text-white' : 'border-gray-300 bg-white text-gray-700'}`}>{item}</button>)}</div></td></tr>
      </tbody></table></div>
    </header>

    {notice && <p role="status" className="rounded-lg bg-purple-50 px-4 py-3 text-sm text-purple-800">{notice}</p>}

    <section className="overflow-x-auto rounded-xl border bg-white shadow-sm">
      <table className="w-full min-w-[850px] border-collapse text-left text-sm"><thead style={{ backgroundColor: '#801b70' }} className="text-white"><tr>{['No', 'Individual Target', 'Quarterly Result Achieved', 'Execute'].map(label => <th key={label} className="border border-white/30 px-3 py-3 font-semibold">{label}</th>)}</tr></thead>
        <tbody>{annualTargets.length ? annualTargets.map((plan, index) => {
          const key = `${plan.id}:${financialYear}:${quarter}`;
          const saved = Boolean(existingQuarterRecord(plan.id));
          const editing = Boolean(editingResults[key]);
          return <tr key={plan.id}><td className={cell}>{index + 1}</td><td className={cell}>{plan.target || plan.title || '—'}</td><td className={cell}><textarea rows={2} readOnly={saved && !editing} value={achievedValue(plan)} onChange={event => setResults(current => ({ ...current, [key]: event.target.value }))} className={`${input} ${saved && !editing ? 'bg-gray-50' : ''}`} placeholder="Enter result achieved this quarter" /></td><td className={`${cell} w-28`}>{saved && !editing ? <button type="button" onClick={() => setEditingResults(current => ({ ...current, [key]: true }))} className="rounded border border-[#801b70] px-4 py-2 text-xs font-semibold text-[#801b70]">Edit</button> : <button type="button" disabled={busyKey === key} onClick={() => void saveQuarterResult(plan)} className="rounded bg-[#801b70] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyKey === key ? 'Saving…' : 'Save'}</button>}</td></tr>;
        }) : <tr><td colSpan={4} className={cell}></td></tr>}</tbody>
      </table>
      <p className="border-t px-4 py-3 text-sm text-gray-600">*Below add adhoc assignment that you had not anticipated during annual targets setting</p>
    </section>

    <section className="overflow-x-auto rounded-xl border bg-white shadow-sm">
      <h3 className="px-4 py-3 text-center font-bold text-gray-900">QUARTERLY ADDITIONAL ASSIGNMENT</h3>
      <table className="w-full min-w-[650px] border-collapse text-left text-sm"><thead style={{ backgroundColor: '#801b70' }} className="text-white"><tr>{['No', 'Assignment', 'Execute'].map(label => <th key={label} className="border border-white/30 px-3 py-3 font-semibold">{label}</th>)}</tr></thead>
        <tbody>
          <tr className="bg-purple-50/50"><td className={cell}>New</td><td className={cell}><input value={assignmentText} onChange={event => setAssignmentText(event.target.value)} className={input} placeholder="Unplanned assignment" /></td><td className={`${cell} w-28`}><button type="button" disabled={busyKey === 'new-assignment'} onClick={() => void saveAssignment()} className="rounded bg-[#801b70] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busyKey === 'new-assignment' ? 'Saving…' : 'Add'}</button></td></tr>
          {selectedAssignments.map((item, index) => <tr key={item.id}><td className={cell}>{index + 1}</td><td className={cell}>{editingAssignment === item.id ? <input value={assignmentEditText} onChange={event => setAssignmentEditText(event.target.value)} className={input} /> : item.assignment}</td><td className={cell}>{editingAssignment === item.id ? <div className="flex gap-2"><button type="button" disabled={busyKey === item.id} onClick={() => void saveAssignment(item.id)} className="rounded bg-[#801b70] px-3 py-2 text-xs font-semibold text-white">Save</button><button type="button" onClick={() => setEditingAssignment(null)} className="rounded border px-3 py-2 text-xs">Cancel</button></div> : <div className="flex gap-2"><button type="button" onClick={() => { setEditingAssignment(item.id); setAssignmentEditText(item.assignment); }} className="rounded border px-3 py-2 text-xs text-purple-700">Edit</button><button type="button" onClick={() => void deleteAssignment(item.id)} className="rounded border px-3 py-2 text-xs text-red-700">Delete</button></div>}</td></tr>)}
        </tbody>
      </table>
    </section>
  </div>;
}
