'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../lib/authContext';

type EmployeeContext = { id: string; employeeNumber?: string; payrollNumber?: string | null; fullName?: string; dept?: string; position?: string; grade?: string | null; dutyStation?: string | null; region?: string | null };
type DepartmentObjective = { id: string; title: string; description?: string; dept?: string };
type Target = { id: string; objective: string; linkedTargetId?: string; target: string; specificActivities?: string; requiredResources?: string; expectedOutcomes?: string; performanceIndicators?: string; startDate?: string | null; dueDate: string; financialYear?: string | null; detailsJson?: string | null; reportJson?: string | null; year: number; status: string };
type Assignment = { id: string; financialYear: string; assignment: string; assignedBy?: string | null; dateAssigned?: string | null; completionDate?: string | null; status?: string; role?: string | null; achievements?: string | null; startDate?: string | null; endDate?: string | null };
type Form = { linkedTargetId: string; target: string; specificActivities: string; requiredResources: string; expectedOutcomes: string; performanceIndicators: string; startDate: string; dueDate: string; resultAchieved: string; supportingDocument: { name: string; type: string; dataUrl: string } | null };
type AssignmentForm = { assignment: string; assignedBy: string; dateAssigned: string; completionDate: string; status: string };

const blankTarget = (start: string, end: string): Form => ({ linkedTargetId: '', target: '', specificActivities: '', requiredResources: '', expectedOutcomes: '', performanceIndicators: '', startDate: start, dueDate: end, resultAchieved: '', supportingDocument: null });
const blankAssignment = (): AssignmentForm => ({ assignment: '', assignedBy: '', dateAssigned: new Date().toLocaleDateString('en-CA'), completionDate: '', status: 'Not Started' });
const readJson = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
const readApiResponse = async (response: Response) => {
  const text = await response.text();
  if (!text) return { error: `The server returned an empty response (HTTP ${response.status}).` };
  try { return JSON.parse(text); } catch { return { error: `The server returned an invalid response (HTTP ${response.status}).` }; }
};
const dateOnly = (value?: string | null) => value ? String(value).slice(0, 10) : '';

export default function IndividualTargetsPanel() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<'targets' | 'assignments'>('targets');
  const [employee, setEmployee] = useState<EmployeeContext | null>(null);
  const [supervisor, setSupervisor] = useState('');
  const currentYear = new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
  const [financialYearStart, setFinancialYearStart] = useState(currentYear);
  const [objectives, setObjectives] = useState<DepartmentObjective[]>([]);
  const [targets, setTargets] = useState<Target[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [variations, setVariations] = useState<any[]>([]);
  const [variationForm, setVariationForm] = useState({ targetId: '', variationType: 'amend', proposedTarget: '', justification: '' });
  const [editingVariationId, setEditingVariationId] = useState('');
  const [appraisalRatings, setAppraisalRatings] = useState<any[]>([]);
  const [form, setForm] = useState<Form>(() => blankTarget(`${currentYear}-07-01`, `${currentYear + 1}-06-30`));
  const [assignmentForm, setAssignmentForm] = useState<AssignmentForm>(blankAssignment());
  const [editingTarget, setEditingTarget] = useState<string | null>(null);
  const [editingAssignment, setEditingAssignment] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const employeeId = user?.employeeId || user?.id || '';
  const fiscalYear = `${financialYearStart}/${financialYearStart + 1}`;
  const fiscalStart = `${financialYearStart}-07-01`;
  const fiscalEnd = `${financialYearStart + 1}-06-30`;

  useEffect(() => {
    setTab(searchParams.get('section') === 'additional-assignments' ? 'assignments' : 'targets');
  }, [searchParams]);
  useEffect(() => setForm(current => ({ ...current, startDate: fiscalStart, dueDate: fiscalEnd })), [fiscalStart, fiscalEnd]);
  useEffect(() => {
    setForm(current => current.linkedTargetId && !objectives.some(item => item.id === current.linkedTargetId) ? { ...current, linkedTargetId: '' } : current);
  }, [objectives]);

  const load = useCallback(async () => {
    if (!employeeId) return;
    const [metadataResponse, targetResponse, assignmentResponse, submissionResponse, objectiveResponse, appraisalResponse, variationResponse] = await Promise.all([
      fetch('/api/performance/employee-detail?metadata=1'),
      fetch(`/api/performance/workplans?employeeId=${encodeURIComponent(employeeId)}`),
      fetch('/api/performance/additional-assignments'),
      fetch(['hod', 'hr'].includes((user?.role || '').toLowerCase()) ? '/api/performance/submissions?mine=1' : '/api/performance/submissions'),
      fetch(`/api/performance/department-targets?picker=1&financialYear=${encodeURIComponent(fiscalYear)}`),
      fetch('/api/performance/employee-detail'),
      fetch('/api/performance/target-variations'),
    ]);
    const metadata = metadataResponse.ok ? await metadataResponse.json() : null;
    const targetData = targetResponse.ok ? await targetResponse.json() : [];
    const assignmentData = assignmentResponse.ok ? await assignmentResponse.json() : [];
    const submissionData = submissionResponse.ok ? await submissionResponse.json() : [];
    const objectiveData = objectiveResponse.ok ? await objectiveResponse.json() : [];
    const appraisalData = appraisalResponse.ok ? await appraisalResponse.json() : {};
    const variationData = variationResponse.ok ? await variationResponse.json() : [];
    setEmployee(metadata?.employee || null);
    setSupervisor(metadata?.departmentHead?.name || 'Not assigned');
    setTargets(Array.isArray(targetData) ? targetData : []);
    setAssignments(Array.isArray(assignmentData) ? assignmentData : []);
    setSubmissions(Array.isArray(submissionData) ? submissionData : []);
    setObjectives(Array.isArray(objectiveData) ? objectiveData : []);
    setAppraisalRatings(Array.isArray(appraisalData?.ratings) ? appraisalData.ratings : []);
    setVariations(Array.isArray(variationData) ? variationData : []);
  }, [employeeId, user?.dept, user?.role, fiscalYear]);
  useEffect(() => { void load().catch(error => setNotice(error instanceof Error ? error.message : 'Could not load performance targets.')); }, [load]);

  const supervisorTitle = ['hod', 'hr'].includes((user?.role || '').toLowerCase()) ? 'HOS' : 'HOD';
  const planningSubmission = submissions.find(row => row.stage === 'planning');
  const canEditDraft = !planningSubmission || ['ReviewRequested', 'Completed'].includes(planningSubmission.status);
  const selectedTargets = useMemo(() => targets.filter(row => (row.financialYear || `${row.year}/${row.year + 1}`) === fiscalYear && row.linkedTargetId === form.linkedTargetId), [targets, fiscalYear, form.linkedTargetId]);
  const selectedAssignments = useMemo(() => assignments.filter(row => row.financialYear === fiscalYear), [assignments, fiscalYear]);
  const chosenObjective = objectives.find(row => row.id === form.linkedTargetId);
  const fiscalYears = Array.from({ length: 5 }, (_, index) => currentYear - 2 + index);

  const uploadDocument = async (file?: File) => {
    if (!file) { setForm(value => ({ ...value, supportingDocument: null })); return; }
    if (!(file.type === 'application/pdf' || file.type.startsWith('image/'))) { setNotice('Attach a PDF or image file.'); return; }
    if (file.size > 8 * 1024 * 1024) { setNotice('The supporting document must be 8 MB or smaller.'); return; }
    const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || '')); reader.onerror = () => reject(new Error('Could not read the selected file.')); reader.readAsDataURL(file); });
    setForm(value => ({ ...value, supportingDocument: { name: file.name, type: file.type, dataUrl } }));
    setNotice('Supporting document attached. Save the target to keep it.');
  };

  const saveTarget = async () => {
    if (!employee || !form.linkedTargetId || !form.target.trim() || !form.specificActivities.trim() || !form.requiredResources.trim() || !form.expectedOutcomes.trim() || !form.performanceIndicators.trim() || !form.startDate || !form.dueDate) {
      setNotice('Complete the departmental objective, target, tasks, resources, expected results, indicators and dates.'); return;
    }
    if (form.startDate < fiscalStart || form.startDate > fiscalEnd || form.dueDate < form.startDate || form.dueDate > fiscalEnd) { setNotice(`Dates must fall within the ${fiscalYear} appraisal year.`); return; }
    setBusy(true); setNotice('');
    const body = {
      employeeId: employee.id,
      title: form.target.trim(),
      objective: chosenObjective?.title || '',
      linkedTargetId: form.linkedTargetId,
      target: form.target.trim(),
      specificActivities: form.specificActivities.trim(),
      requiredResources: form.requiredResources.trim(),
      expectedOutcomes: form.expectedOutcomes.trim(),
      performanceIndicators: form.performanceIndicators.trim(),
      startDate: form.startDate,
      dueDate: form.dueDate,
      financialYear: fiscalYear,
      status: 'Not Started',
      detailsJson: { supportingDocument: form.supportingDocument },
      reportJson: { actualAchievements: form.resultAchieved },
    };
    try {
      const existingTargetId = editingTarget && editingTarget !== 'new' ? editingTarget : null;
      const response = await fetch(`/api/performance/workplans${existingTargetId ? `/${existingTargetId}` : ''}`, { method: existingTargetId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Could not save the individual target.');
      setNotice(editingTarget && editingTarget !== 'new' ? 'Individual target updated.' : 'Individual target saved.');
      setForm(blankTarget(fiscalStart, fiscalEnd)); setEditingTarget(null); setFormOpen(false); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the individual target.'); }
    finally { setBusy(false); }
  };

  const submitPlanning = async () => {
    if (!selectedTargets.length) { setNotice('Save at least one individual target before submitting your plan.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/performance/submissions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage: 'planning' }) });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Could not submit the plan to your HOD.');
      setNotice(`Your individual targets have been submitted to your ${supervisorTitle}.`);
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not submit the plan to your HOD.'); }
    finally { setBusy(false); }
  };

  const submitVariation = async () => {
    if (!variationForm.proposedTarget.trim() || !variationForm.justification.trim()) { setNotice('Enter the proposed target and explain why it needs to change.'); return; }
    setBusy(true); setNotice('');
    try {
      const original = selectedTargets.find(target => target.id === variationForm.targetId);
      const response = await fetch('/api/performance/target-variations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editingVariationId || undefined, financialYear: fiscalYear, targetId: variationForm.targetId || null, variationType: variationForm.variationType, originalTarget: original?.target || '', proposedTarget: variationForm.proposedTarget, justification: variationForm.justification }) });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || 'Could not submit the target variation.');
      setVariationForm({ targetId: '', variationType: 'amend', proposedTarget: '', justification: '' });
      setEditingVariationId('');
      setNotice(`Target variation request sent to your ${supervisorTitle}. Existing approved targets remain unchanged.`); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not submit target variation.'); }
    finally { setBusy(false); }
  };

  const editTarget = (row: Target) => {
    const details = readJson(row.detailsJson);
    const report = readJson(row.reportJson);
    setForm({ linkedTargetId: row.linkedTargetId || objectives.find(objective => objective.title === row.objective)?.id || '', target: row.target || '', specificActivities: row.specificActivities || '', requiredResources: row.requiredResources || '', expectedOutcomes: row.expectedOutcomes || '', performanceIndicators: row.performanceIndicators || '', startDate: dateOnly(row.startDate) || fiscalStart, dueDate: dateOnly(row.dueDate) || fiscalEnd, resultAchieved: report.actualAchievements || report.actualAchievement || '', supportingDocument: details.supportingDocument || null });
    setEditingTarget(row.id); setFormOpen(true); setTab('targets'); setNotice('');
  };

  const deleteTarget = async (row: Target) => {
    if (!window.confirm('Delete this individual target?')) return;
    const response = await fetch(`/api/performance/workplans/${row.id}`, { method: 'DELETE' });
    const result = await readApiResponse(response);
    if (!response.ok) { setNotice(result.error || 'Could not delete the target.'); return; }
    setTargets(current => current.filter(target => target.id !== row.id)); setNotice('Individual target deleted.');
  };

  const saveAssignment = async () => {
    if (!assignmentForm.assignment.trim() || !assignmentForm.assignedBy.trim() || !assignmentForm.dateAssigned) { setNotice('Enter the assignment, date assigned and assigned by.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`/api/performance/additional-assignments${editingAssignment ? `/${editingAssignment}` : ''}`, { method: editingAssignment ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assignment: assignmentForm.assignment, assignedBy: assignmentForm.assignedBy, dateAssigned: assignmentForm.dateAssigned, completionDate: assignmentForm.completionDate, status: assignmentForm.status, financialYear: fiscalYear }) });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error([result.error, result.details].filter(Boolean).join(' ' ) || 'Could not save the assignment.');
      setAssignmentForm(blankAssignment()); setEditingAssignment(null); setAssignmentOpen(false); setNotice('Additional assignment saved.'); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the assignment.'); }
    finally { setBusy(false); }
  };

  const editAssignment = (row: Assignment) => { setAssignmentForm({ assignment: row.assignment, assignedBy: row.assignedBy || '', dateAssigned: dateOnly(row.dateAssigned || row.startDate), completionDate: dateOnly(row.completionDate || row.endDate), status: row.status || 'Not Started' }); setEditingAssignment(row.id); setAssignmentOpen(true); setTab('assignments'); };
  const deleteAssignment = async (row: Assignment) => {
    if (!window.confirm('Delete this additional assignment?')) return;
    const response = await fetch(`/api/performance/additional-assignments/${row.id}`, { method: 'DELETE' });
    const result = await readApiResponse(response);
    if (!response.ok) { setNotice(result.error || 'Could not delete the assignment.'); return; }
    setAssignments(current => current.filter(item => item.id !== row.id)); setNotice('Additional assignment deleted.');
  };

  const saveAchievement = async (row: Target, value: string) => {
    const report = readJson(row.reportJson);
    if ((report.actualAchievements || report.actualAchievement || '') === value) return;
    const response = await fetch(`/api/performance/workplans/${row.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportJson: { ...report, actualAchievements: value } }) });
    const result = await readApiResponse(response);
    if (!response.ok) { setNotice(result.error || 'Could not save the result achieved.'); return; }
    setTargets(current => current.map(item => item.id === row.id ? { ...item, reportJson: JSON.stringify({ ...report, actualAchievements: value }) } : item));
    setNotice('Result achieved saved.');
  };

  const cell = 'border border-gray-300 px-2 py-2 align-top';
  const renderTargetEditorRow = (row?: Target, index?: number) => {
    const details = readJson(row?.detailsJson);
    const report = readJson(row?.reportJson);
    const inputClass = 'w-full min-w-32 rounded border border-gray-300 bg-white p-2 text-xs';
    return <tr key={row?.id || 'new-target'} className="bg-purple-50/40 align-top">
      <td className={cell}>{index ?? ''}</td>
      <td className={cell}>{objectives.find(objective => objective.id === form.linkedTargetId)?.title || ''}</td>
      <td className={cell}><textarea rows={3} value={form.target} onChange={event => setForm(value => ({ ...value, target: event.target.value }))} className={`${inputClass} min-w-44`} /></td>
      <td className={cell}><textarea rows={3} value={form.specificActivities} onChange={event => setForm(value => ({ ...value, specificActivities: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><textarea rows={3} value={form.requiredResources} onChange={event => setForm(value => ({ ...value, requiredResources: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><textarea rows={3} value={form.expectedOutcomes} onChange={event => setForm(value => ({ ...value, expectedOutcomes: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><textarea rows={3} value={form.performanceIndicators} onChange={event => setForm(value => ({ ...value, performanceIndicators: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><input type="date" min={fiscalStart} max={fiscalEnd} value={form.startDate} onChange={event => setForm(value => ({ ...value, startDate: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><input type="date" min={form.startDate || fiscalStart} max={fiscalEnd} value={form.dueDate} onChange={event => setForm(value => ({ ...value, dueDate: event.target.value }))} className={inputClass} /></td>
      <td className={cell}><textarea rows={2} value={form.resultAchieved} onChange={event => setForm(value => ({ ...value, resultAchieved: event.target.value }))} className={inputClass} placeholder="Result achieved" /></td>
      <td className={cell}><input type="file" accept="application/pdf,image/*" onChange={event => void uploadDocument(event.target.files?.[0])} className={inputClass} />{(form.supportingDocument?.name || details.supportingDocument?.name) && <span className="mt-1 block max-w-40 break-words text-[11px]">{form.supportingDocument?.name || details.supportingDocument?.name}</span>}</td>
      <td className={cell}><div className="flex flex-col gap-1"><button type="button" disabled={busy} onClick={() => void saveTarget()} className="rounded bg-[#801b70] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button><button type="button" onClick={() => { setEditingTarget(null); setFormOpen(false); setForm(current => blankTarget(fiscalStart, fiscalEnd)); }} className="rounded border px-3 py-1 text-xs">Cancel</button></div></td>
    </tr>;
  };

  return <div className="space-y-4 bg-white p-3">
    <table className="w-full border-collapse text-sm"><tbody>
      <tr><th className="w-44 border border-gray-300 bg-gray-100 px-3 py-2 text-left">Vote:</th><td className="border border-gray-300 px-3 py-2">Uwezo Fund Oversight Board</td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Head:</th><td className="border border-gray-300 px-3 py-2">{employee?.dept || user?.dept || ''}</td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Sub-Head:</th><td className="border border-gray-300 px-3 py-2">{employee?.position || ''}</td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Full Names:</th><td className="border border-gray-300 px-3 py-2">{employee?.fullName || user?.name || ''}</td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Financial Year:</th><td className="border border-gray-300 px-3 py-2"><select value={financialYearStart} onChange={event => { const year = Number(event.target.value); setFinancialYearStart(year); setForm(current => ({ ...blankTarget(`${year}-07-01`, `${year + 1}-06-30`), linkedTargetId: current.linkedTargetId })); setEditingTarget(null); setFormOpen(false); }} className="rounded border bg-white px-2 py-1">{fiscalYears.map(year => <option key={year} value={year}>{year}/{year + 1}</option>)}</select></td></tr>
      <tr><th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left">Department Objectives:</th><td className="border border-gray-300 px-3 py-2"><select value={form.linkedTargetId} onChange={event => { setForm(current => ({ ...current, linkedTargetId: event.target.value })); setEditingTarget(null); setFormOpen(false); }} className="w-full max-w-xl rounded border bg-white px-2 py-1"><option value="">Select</option>{objectives.map(objective => <option key={objective.id} value={objective.id}>{['hod', 'hr'].includes((user?.role || '').toLowerCase()) && objective.dept ? `${objective.title} — ${objective.dept}` : objective.title}</option>)}</select></td></tr>
    </tbody></table>
    {notice && <p role="status" className="text-sm text-[#801b70]">{notice}</p>}
    <div className="overflow-x-auto">
      <h3 className="bg-[#801b70] px-3 py-2 text-center text-sm font-bold text-white">PAS TARGETS</h3>
      <table className="min-w-[1200px] w-full border-collapse text-left text-xs"><thead className="bg-gray-200"><tr>{['No', 'Department Objective', 'Individual Target', 'Task Description', 'Resources Required', 'Expected Results', 'Performance Indicators', 'Start date', 'End date', 'Result Achieved', 'Evidence Upload', 'Execute'].map(label => <th key={label} className="border border-gray-300 px-2 py-2 font-semibold">{label}</th>)}</tr></thead>
        <tbody>
          {formOpen && editingTarget === 'new' && renderTargetEditorRow()}
          {selectedTargets.map((row, index) => { if (editingTarget === row.id) return renderTargetEditorRow(row, index + 1); const details = readJson(row.detailsJson); const report = readJson(row.reportJson); const objectiveTitle = objectives.find(item => item.id === row.linkedTargetId)?.title || row.objective || ''; return <tr key={row.id}><td className={cell}>{index + 1}</td><td className={cell}>{objectiveTitle}</td><td className={cell}>{row.target}</td><td className={`${cell} whitespace-pre-wrap`}>{row.specificActivities || ''}</td><td className={`${cell} whitespace-pre-wrap`}>{row.requiredResources || ''}</td><td className={`${cell} whitespace-pre-wrap`}>{row.expectedOutcomes || ''}</td><td className={`${cell} whitespace-pre-wrap`}>{row.performanceIndicators || ''}</td><td className={cell}>{dateOnly(row.startDate)}</td><td className={cell}>{dateOnly(row.dueDate)}</td><td className={cell}><textarea rows={2} defaultValue={report.actualAchievements || report.actualAchievement || ''} key={`${row.id}-${report.actualAchievements || report.actualAchievement || ''}`} onBlur={event => void saveAchievement(row, event.target.value)} className="w-full min-w-36 rounded border border-gray-300 p-2 text-xs" placeholder="Enter result achieved" /></td><td className={cell}>{details.supportingDocument?.dataUrl ? <a href={details.supportingDocument.dataUrl} download={details.supportingDocument.name} className="text-[#801b70] underline">{details.supportingDocument.name}</a> : ''}</td><td className={cell}><button type="button" onClick={() => editTarget(row)} className="text-[#801b70] underline">Execute</button></td></tr>; })}
          {!selectedTargets.length && !formOpen && <tr><td colSpan={12} className="border border-gray-300 px-3 py-6 text-center text-gray-500"></td></tr>}
        </tbody>
      </table>
      {form.linkedTargetId && <button type="button" onClick={() => { setEditingTarget('new'); setForm(current => ({ ...blankTarget(fiscalStart, fiscalEnd), linkedTargetId: current.linkedTargetId })); setFormOpen(true); }} className="mt-2 text-sm font-semibold text-[#801b70] underline">Add</button>}
    </div>
    <p className="text-sm">*Below add adhoc assignment that you had not anticipated during annual targets setting</p>
    <div className="overflow-x-auto">
      <h3 className="bg-[#801b70] px-3 py-2 text-center text-sm font-bold text-white">ADDITIONAL ASSIGNMENT</h3>
      <table className="min-w-[900px] w-full border-collapse text-left text-sm"><thead className="bg-gray-200"><tr>{['No', 'Assignment', 'Date Assigned', 'Assigned By', 'Completion date', 'Status', 'Execute'].map(label => <th key={label} className="border border-gray-300 px-2 py-2 font-semibold">{label}</th>)}</tr></thead>
        <tbody>
          {assignmentOpen && !editingAssignment && <tr className="bg-purple-50/40">
            <td className={cell}></td>
            <td className={cell}><textarea rows={2} value={assignmentForm.assignment} onChange={event => setAssignmentForm(value => ({ ...value, assignment: event.target.value }))} className="w-full rounded border p-2 text-sm" /></td>
            <td className={cell}><input type="date" value={assignmentForm.dateAssigned} onChange={event => setAssignmentForm(value => ({ ...value, dateAssigned: event.target.value }))} className="rounded border p-1" /></td>
            <td className={cell}><input value={assignmentForm.assignedBy} onChange={event => setAssignmentForm(value => ({ ...value, assignedBy: event.target.value }))} className="w-full rounded border p-1" /></td>
            <td className={cell}><input type="date" value={assignmentForm.completionDate} onChange={event => setAssignmentForm(value => ({ ...value, completionDate: event.target.value }))} className="rounded border p-1" /></td>
            <td className={cell}><select value={assignmentForm.status} onChange={event => setAssignmentForm(value => ({ ...value, status: event.target.value }))} className="rounded border p-1"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></td>
            <td className={cell}><button type="button" disabled={busy} onClick={() => void saveAssignment()} className="text-[#801b70] underline">{busy ? 'Saving…' : 'Save'}</button></td>
          </tr>}
          {selectedAssignments.map((row, index) => editingAssignment === row.id ? <tr key={row.id} className="bg-purple-50/40">
            <td className={cell}>{index + 1}</td>
            <td className={cell}><textarea rows={2} value={assignmentForm.assignment} onChange={event => setAssignmentForm(value => ({ ...value, assignment: event.target.value }))} className="w-full rounded border p-2 text-sm" /></td>
            <td className={cell}><input type="date" value={assignmentForm.dateAssigned} onChange={event => setAssignmentForm(value => ({ ...value, dateAssigned: event.target.value }))} className="rounded border p-1" /></td>
            <td className={cell}><input value={assignmentForm.assignedBy} onChange={event => setAssignmentForm(value => ({ ...value, assignedBy: event.target.value }))} className="w-full rounded border p-1" /></td>
            <td className={cell}><input type="date" value={assignmentForm.completionDate} onChange={event => setAssignmentForm(value => ({ ...value, completionDate: event.target.value }))} className="rounded border p-1" /></td>
            <td className={cell}><select value={assignmentForm.status} onChange={event => setAssignmentForm(value => ({ ...value, status: event.target.value }))} className="rounded border p-1"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></td>
            <td className={cell}><button type="button" disabled={busy} onClick={() => void saveAssignment()} className="text-[#801b70] underline">Save</button></td>
          </tr> : <tr key={row.id}><td className={cell}>{index + 1}</td><td className={`${cell} whitespace-pre-wrap`}>{row.assignment}</td><td className={cell}>{dateOnly(row.dateAssigned || row.startDate)}</td><td className={cell}>{row.assignedBy || ''}</td><td className={cell}>{dateOnly(row.completionDate || row.endDate)}</td><td className={cell}>{row.status || ''}</td><td className={cell}><button type="button" onClick={() => editAssignment(row)} className="text-[#801b70] underline">Execute</button></td></tr>)}
        </tbody>
      </table>
      <button type="button" onClick={() => { setEditingAssignment(null); setAssignmentForm({ ...blankAssignment(), assignedBy: supervisor }); setAssignmentOpen(true); }} className="mt-2 text-sm font-semibold text-[#801b70] underline">Add</button>
    </div>
  </div>;
}
