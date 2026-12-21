'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';

type TrainingData = { employees: any[]; requests: any[]; records: any[]; enrollments: any[]; courses: any[] };
const blank: TrainingData = { employees: [], requests: [], records: [], enrollments: [], courses: [] };
const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function EmployeeTrainingDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<TrainingData>(blank);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingRequest, setEditingRequest] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [completionFiles, setCompletionFiles] = useState<Record<string, { certificate?: File; report?: File }>>({});
  const [submittingCompletion, setSubmittingCompletion] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: '', courseName: '', provider: '', mode: 'Physical', registrationNumber: '', estimatedCost: '', proformaInvoice: '', admissionLetter: '', startDate: '', endDate: '', justification: '', expectedOutcomes: '', previousTraining: false });
  const load = async () => {
    if (!user) return;
    try {
      const response = await fetch(`/api/employee/training-summary?employeeId=${encodeURIComponent(user.employeeId || user.email || user.id || '')}`);
      if (!response.ok) throw new Error('Unable to load training history.');
      const result = await response.json();
      const self = result.employees?.find((e: any) => e.email === user.email || e.employeeNumber === user.employeeId);
      const employees = result.employees?.length ? result.employees : [{ id: user.employeeId || user.id, employeeNumber: user.employeeId, fullName: user.name, email: user.email, dept: user.dept, position: user.position }];
      setData({ ...blank, ...result, employees });
      setForm(f => ({ ...f, employeeId: f.employeeId || self?.id || employees[0]?.id || '' }));
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load training history.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [user]);
  const employee = data.employees.find(person => person.id === form.employeeId);
  const totalHours = useMemo(() => data.records.reduce((sum, item) => sum + Number(item.hoursAwarded || 0), 0), [data.records]);
  const ownEmployee = data.employees.find(person => person.email === user?.email || person.employeeNumber === user?.employeeId || person.id === user?.employeeId || person.id === user?.id) || employee;
  const ownEmployeeIds = new Set([ownEmployee?.id, ownEmployee?.employeeNumber].filter(Boolean));
  const ownEnrollments = data.enrollments.filter(item => ownEmployeeIds.has(item.employeeId));
  const ownTrainingRecords = data.records.filter(item => ownEmployeeIds.has(item.employeeId));
  const approvedRequests = data.requests.filter(item => ['HR Approved', 'HOS Approved', 'Finance Approved'].includes(item.status) || item.currentStage === 'Complete');
  const completionTraining = approvedRequests.filter(item => {
    const end = new Date(item.preferredEndDate); end.setHours(0, 0, 0, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return end < today;
  });
  const fileAsDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const normalizedMime = file.type && file.type !== 'application/octet-stream'
        ? file.type
        : file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream';
      resolve(result.replace(/^data:[^;,]*;base64,/i, `data:${normalizedMime};base64,`));
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
  const submitCompletion = async (request: any) => {
    const files = completionFiles[request.id];
    if (!files?.certificate || !files.report) { setError('Attach both the training certificate and the training report before submitting.'); return; }
    if (!['application/pdf', 'image/png', 'image/jpeg'].includes(files.certificate.type) || files.certificate.size > 5 * 1024 * 1024) { setError('Certificate must be a PDF, PNG or JPG no larger than 5 MB.'); return; }
    if (files.report.size > 10 * 1024 * 1024) { setError('Training report must be 10 MB or smaller.'); return; }
    setError(''); setSubmittingCompletion(request.id);
    try {
      const [certFileUrl, reportFileUrl] = await Promise.all([fileAsDataUrl(files.certificate), fileAsDataUrl(files.report)]);
      const response = await fetch('/api/training/records', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId: ownEmployee?.id, trainingRequestId: request.id, courseName: request.courseRequested, provider: request.trainingProvider, completionDate: request.preferredEndDate, certFileUrl, reportFileUrl }) });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || 'Could not submit the training completion documents.');
      setNotice(`Certificate and training report submitted to HR for ${request.courseRequested}.`);
      setCompletionFiles(current => { const next = { ...current }; delete next[request.id]; return next; });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not submit the training completion documents.'); }
    finally { setSubmittingCompletion(null); }
  };

  const submit = async () => {
    setError('');
    if (!form.employeeId || !form.courseName.trim() || !form.provider.trim() || !form.mode || !form.registrationNumber.trim() || !form.estimatedCost || !form.proformaInvoice || !form.admissionLetter || !form.startDate || !form.endDate || !form.justification.trim()) { setError('Complete all required fields and attach both PDF documents.'); return; }
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9/-]+$/.test(form.registrationNumber.trim())) { setError('Registration number must contain both letters and numbers.'); return; }
    if (new Date(form.endDate) < new Date(form.startDate)) { setError('End date must be on or after the start date.'); return; }
    if (!Number.isFinite(Number(form.estimatedCost)) || Number(form.estimatedCost) < 0) { setError('Enter a valid estimated cost.'); return; }
    setSaving(true);
    try {
      const payload = {
        employeeId: employee?.id || form.employeeId, employeeEmail: employee?.email || user?.email, employeeName: employee?.fullName || user?.name,
        employeeType: user?.role === 'intern' ? 'Intern' : 'Employee', dept: employee?.dept || user?.dept, position: employee?.position || user?.position,
        courseRequested: form.courseName.trim(), source: 'Employee request', priority: 'Medium', targetYear: new Date(form.startDate).getFullYear(), estimatedCost: Number(form.estimatedCost), justification: form.justification.trim(),
        trainingProvider: form.provider.trim(), trainingMode: form.mode, regNo: form.registrationNumber.trim(), proformaInvoice: form.proformaInvoice, admissionLetter: form.admissionLetter,
        preferredStartDate: form.startDate, preferredEndDate: form.endDate, expectedOutcomes: form.expectedOutcomes.trim(), previousTraining: form.previousTraining,
      };
      const response = await fetch(editingRequest ? `/api/training/requests/${encodeURIComponent(editingRequest.id)}` : '/api/training/requests', { method: editingRequest ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const detail = [result?.error, result?.details].filter(Boolean).join(': ');
        throw new Error(detail || `Training request failed (HTTP ${response.status}). Please try again or contact HR.`);
      }
      setShowForm(false); setEditingRequest(null); setNotice(editingRequest ? 'Training request updated and resubmitted for review.' : 'Training request submitted to HR for review.'); setForm(f => ({ ...f, courseName: '', provider: '', mode: 'Physical', registrationNumber: '', estimatedCost: '', proformaInvoice: '', admissionLetter: '', startDate: '', endDate: '', justification: '', expectedOutcomes: '', previousTraining: false })); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Training need could not be submitted.'); }
    finally { setSaving(false); }
  };
  if (!user) return null;
  if (loading) return <div className="p-8 text-center text-gray-500">Loading training…</div>;

  const card = (title: string, value: string | number) => <div key={title} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-gray-500">{title}</p><p className="mt-2 text-3xl font-bold text-gray-900">{value}</p></div>;
  const sectionTitle = (title: string) => <h2 className="text-lg font-semibold text-gray-900">{title}</h2>;
  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">My training</h1><p className="mt-1 text-sm text-gray-500">Your learning history, enrolments and raised needs.</p></div><button onClick={() => { setError(''); setEditingRequest(null); setShowForm(true); }} className="rounded-lg bg-[#b22698] px-5 py-3 text-sm font-semibold text-white">Raise a training need</button></div>
    {notice && <div role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</div>}
    {error && !showForm && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{card('Total training hours', totalHours.toFixed(1))}{card('Completed courses', data.records.length)}{card('Enrolments', ownEnrollments.length)}{card('Needs raised', data.requests.length)}</div>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b p-5">{sectionTitle('Enrolments')}</div><div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr>{['Course', 'Session date', 'Status'].map(x => <th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{ownEnrollments.length ? ownEnrollments.map(item => <tr key={item.id} className="border-t"><td className="px-5 py-4 font-medium">{item.program?.title || item.courseName || 'Training course'}</td><td className="px-5 py-4">{dateLabel(item.program?.startDate)}</td><td className="px-5 py-4">{item.completionStatus || 'Enrolled'}</td></tr>) : <tr><td colSpan={3} className="px-5 py-10 text-center text-gray-500">No training enrolments.</td></tr>}</tbody></table></div></section>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b p-5">{sectionTitle('Completed training')}<p className="mt-1 text-sm text-gray-500">After an approved training’s allocated end date, attach your certificate and report for HR.</p></div>{error && <div role="alert" className="mx-5 mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}<div className="divide-y">{completionTraining.length ? completionTraining.map(item => { const existing = data.records.find(record => record.trainingRequestId === item.id); const files = completionFiles[item.id] || {}; const validExisting = existing?.completionReportStatus === 'Submitted to HR' && existing.hasValidCertificate && existing.hasValidReport; const invalidExisting = existing?.completionReportStatus === 'Submitted to HR' && !validExisting; return <div key={item.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end"><div><p className="font-semibold">{item.courseRequested}</p><p className="text-sm text-gray-500">{item.trainingProvider} · {dateLabel(item.preferredStartDate)} – {dateLabel(item.preferredEndDate)}</p>{invalidExisting && <p className="mt-2 text-sm font-medium text-red-700">The previously submitted file is not a valid PDF or supported image. Please attach valid files again.</p>}</div>{validExisting ? <div className="text-sm font-medium text-green-700">Submitted to HR</div> : <><label className="text-sm font-medium">Training certificate (PDF, PNG or JPG) *<input type="file" accept="application/pdf,image/png,image/jpeg" onChange={e => setCompletionFiles(current => ({ ...current, [item.id]: { ...current[item.id], certificate: e.target.files?.[0] } }))} className="mt-1 block w-full rounded-lg border p-2 text-sm" />{files.certificate && <span className="text-xs text-gray-500">{files.certificate.name}</span>}</label><label className="text-sm font-medium">Training report (any file type) *<input type="file" onChange={e => setCompletionFiles(current => ({ ...current, [item.id]: { ...current[item.id], report: e.target.files?.[0] } }))} className="mt-1 block w-full rounded-lg border p-2 text-sm" />{files.report && <span className="text-xs text-gray-500">{files.report.name}</span>}</label><button disabled={submittingCompletion === item.id} onClick={() => void submitCompletion(item)} className="rounded-lg bg-[#b22698] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{submittingCompletion === item.id ? 'Submitting…' : 'Submit to HR'}</button></>}</div>; }) : <p className="px-5 py-10 text-center text-sm text-gray-500">No approved training has passed its allocated end date.</p>}</div></section>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b p-5">{sectionTitle('Training needs')}</div>
      {data.requests.filter(item => Boolean(item.reviewComment) || String(item.status).toLowerCase().includes('review')).map(item => <div key={`review-${item.id}`} className="m-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold text-amber-900">Review requested for {item.courseRequested}</p><p className="mt-2 whitespace-pre-wrap rounded-lg bg-white/70 p-3 text-sm text-amber-800">{item.reviewComment || 'Please review and update this training request.'}</p><p className="mt-2 text-xs text-amber-700">Requested by {item.reviewedBy || (item.currentStage === 'HR' ? 'HR' : 'the reviewer')}</p><button onClick={() => { setEditingRequest(item); setError(''); setForm(f => ({ ...f, courseName: item.courseRequested || '', provider: item.trainingProvider || '', mode: item.trainingMode || 'Physical', registrationNumber: item.regNo || '', estimatedCost: String(item.estimatedCost ?? ''), proformaInvoice: item.proformaInvoice || '', admissionLetter: item.admissionLetter || '', startDate: item.preferredStartDate ? String(item.preferredStartDate).slice(0, 10) : '', endDate: item.preferredEndDate ? String(item.preferredEndDate).slice(0, 10) : '', justification: item.justification || '', expectedOutcomes: item.expectedOutcomes || '', previousTraining: Boolean(item.previousTraining) })); setShowForm(true); }} className="mt-3 rounded-lg bg-[#b22698] px-4 py-2 text-sm font-semibold text-white">Edit & Resubmit</button></div>)}
      <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr>{['Course / topic', 'Priority', 'Target year', 'Status', ''].map(x => <th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{data.requests.length ? data.requests.map(item => <tr key={item.id} className="border-t"><td className="px-5 py-4 font-medium">{item.courseRequested}</td><td className="px-5 py-4">{item.priority || 'Medium'}</td><td className="px-5 py-4">{item.targetYear || '—'}</td><td className="px-5 py-4">{item.status === 'Submitted' ? 'Pending HR review' : item.status}</td><td className="px-5 py-4">{approvedRequests.some(request => request.id === item.id) && <button onClick={() => setSelectedRequest(item)} className="rounded-lg border border-purple-200 px-3 py-1.5 font-medium text-purple-700 hover:bg-purple-50">View</button>}</td></tr>) : <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-500">You have not raised any training needs.</td></tr>}</tbody></table></div></section>
    {selectedRequest && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4" role="dialog" aria-modal="true"><div className="mx-auto my-8 max-w-2xl rounded-2xl bg-white shadow-xl"><div className="flex items-center justify-between border-b p-5"><div><h2 className="text-xl font-bold">Training request</h2><p className="text-sm text-gray-500">{selectedRequest.courseRequested}</p></div><button onClick={() => setSelectedRequest(null)} className="rounded-lg border px-3 py-1.5">Close</button></div><dl className="grid gap-4 p-5 sm:grid-cols-2">{[['Status', selectedRequest.status], ['Provider', selectedRequest.trainingProvider], ['Mode', selectedRequest.trainingMode], ['Registration number', selectedRequest.regNo], ['Source', selectedRequest.source || '—'], ['Priority', selectedRequest.priority || 'Medium'], ['Target year', selectedRequest.targetYear || '—'], ['Allocated start date', dateLabel(selectedRequest.preferredStartDate)], ['Allocated end date', dateLabel(selectedRequest.preferredEndDate)], ['Estimated cost', `KES ${Number(selectedRequest.estimatedCost || 0).toLocaleString()}`], ['Previous related training', selectedRequest.previousTraining ? 'Yes' : 'No'], ['Justification', selectedRequest.justification], ['Expected outcomes', selectedRequest.expectedOutcomes || '—']].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold uppercase text-gray-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{value}</dd></div>)}</dl><div className="flex flex-wrap gap-4 border-t px-5 py-4 text-sm">{selectedRequest.proformaInvoice && <a href={selectedRequest.proformaInvoice} target="_blank" rel="noreferrer" className="text-purple-700 underline">View proforma invoice</a>}{selectedRequest.admissionLetter && <a href={selectedRequest.admissionLetter} target="_blank" rel="noreferrer" className="text-purple-700 underline">View admission letter</a>}</div></div></div>}
    {showForm && <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-50"><main className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6"><button onClick={() => setShowForm(false)} className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-purple-700">← Back</button><section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8"><h1 className="text-2xl font-bold text-gray-900">Training Request</h1><p className="mt-1 text-sm text-gray-500">Submit your training request and supporting documents to HR.</p>{error && <div className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-700">Course Name *<input required value={form.courseName} onChange={e => setForm({ ...form, courseName: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700">Training Provider *<input required value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <fieldset className="text-sm font-medium text-gray-700 sm:col-span-2"><legend>Training Mode *</legend><div className="mt-2 flex gap-5">{['Physical', 'Virtual', 'Hybrid'].map(mode => <label key={mode} className="flex items-center gap-2 font-normal"><input type="radio" name="trainingMode" value={mode} checked={form.mode === mode} onChange={() => setForm({ ...form, mode })} />{mode}</label>)}</div></fieldset>
        <label className="text-sm font-medium text-gray-700">Registration Number *<input required value={form.registrationNumber} onChange={e => setForm({ ...form, registrationNumber: e.target.value })} placeholder="Must contain letters and numbers" className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700">Estimated Cost (KES) *<input required type="number" min="0" step="0.01" value={form.estimatedCost} onChange={e => setForm({ ...form, estimatedCost: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700">Proforma Invoice (PDF) *<input required type="file" accept="application/pdf,.pdf" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (file.type !== 'application/pdf' || file.size > 5 * 1024 * 1024) { setError('Proforma invoice must be a PDF no larger than 5 MB.'); e.target.value = ''; return; } setError(''); const reader = new FileReader(); reader.onload = () => setForm(f => ({ ...f, proformaInvoice: String(reader.result) })); reader.readAsDataURL(file); }} className="mt-1.5 block w-full rounded-lg border px-3 py-2.5" />{form.proformaInvoice && <span className="mt-1 block text-xs text-green-700">PDF attached</span>}</label>
        <label className="text-sm font-medium text-gray-700">Admission Letter (PDF) *<input required type="file" accept="application/pdf,.pdf" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; if (file.type !== 'application/pdf' || file.size > 5 * 1024 * 1024) { setError('Admission letter must be a PDF no larger than 5 MB.'); e.target.value = ''; return; } setError(''); const reader = new FileReader(); reader.onload = () => setForm(f => ({ ...f, admissionLetter: String(reader.result) })); reader.readAsDataURL(file); }} className="mt-1.5 block w-full rounded-lg border px-3 py-2.5" />{form.admissionLetter && <span className="mt-1 block text-xs text-green-700">PDF attached</span>}</label>
        <label className="text-sm font-medium text-gray-700">Start Date *<input required type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700">End Date *<input required type="date" min={form.startDate || undefined} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">Justification *<textarea required rows={4} value={form.justification} onChange={e => setForm({ ...form, justification: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="text-sm font-medium text-gray-700 sm:col-span-2">Expected Outcomes<textarea rows={3} value={form.expectedOutcomes} onChange={e => setForm({ ...form, expectedOutcomes: e.target.value })} className="mt-1.5 w-full rounded-lg border px-3 py-2.5" /></label>
        <label className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2"><input type="checkbox" checked={form.previousTraining} onChange={e => setForm({ ...form, previousTraining: e.target.checked })} />I have undergone previous related training</label>
      </div>
      <div className="mt-8 flex justify-end gap-3 border-t pt-5"><button onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2.5 text-sm">Cancel</button><button disabled={saving} onClick={() => void submit()} className="rounded-lg bg-[#b22698] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Submitting…' : 'Submit Training Request'}</button></div></section></main></div>}
  </div>;
}
