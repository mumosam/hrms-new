'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../lib/authContext';
import { useLeaveStore } from '../lib/leaveStore';
import { calculateDays, calculateLeaveDays, calculateWorkingDays, computeEmployeeBalance, formatLeaveDays, getAvailableLeaveTypes, getMinStartDate, LEAVE_POLICIES, LeaveRequest, LeaveTypeKey } from '../app/hr/leave/leaveData';
import SignaturePad from './SignaturePad';
import { downloadLeaveComputationForm, downloadLeaveComputationSummaryForm } from '../lib/leaveComputationForm';

export default function StaffLeavePortal({ role }: { role: 'Intern' | 'Employee' | 'HOD' }) {
  const { user } = useAuth();
  const { requests, refreshRequests } = useLeaveStore();
  const [showApply, setShowApply] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'success'>('error');
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ type: 'Annual' as LeaveTypeKey, startDate: '', endDate: '', reliever: '', relieverOther: '', handoverNotes: '', contactWhileAway: '', addressWhileAway: '', reason: '', supportingDocumentName: '', applicantSignature: '', salaryPaymentMethod: '', salaryPaymentAddress: '' });
  const [departmentPeople, setDepartmentPeople] = useState<any[]>([]);
  const [policyRows, setPolicyRows] = useState(LEAVE_POLICIES);

  useEffect(() => { void refreshRequests(); }, []);
  useEffect(() => {
    fetch('/api/leave-policies').then(response => response.ok ? response.json() : null).then(rows => {
      if (Array.isArray(rows)) setPolicyRows(rows.map((row: any) => ({ ...LEAVE_POLICIES.find(p => p.type.toLowerCase() === String(row.type).toLowerCase()), ...row, type: row.type as LeaveTypeKey })));
    }).catch(() => undefined);
  }, [role]);
  const employeeId = user?.employeeId || user?.id || '';
  const employeeName = user?.name || '';
  useEffect(() => {
    if (!user) return;
    fetch(`/api/employee/profile?employeeId=${encodeURIComponent(employeeId)}&email=${encodeURIComponent(user.email || '')}`)
      .then(r => r.ok ? r.json() : null).then(data => setProfile(data || null)).catch(() => setProfile(null));
  }, [employeeId, user?.email]);
  const department = user?.dept || profile?.dept || '';
  useEffect(() => {
    if (!department) return;
    fetch(`/api/employees?dept=${encodeURIComponent(department)}`)
      .then(r => r.ok ? r.json() : [])
      .then(rows => setDepartmentPeople(Array.isArray(rows) ? rows.filter(person => person.email !== user?.email && person.employeeNumber !== profile?.employeeNumber) : []))
      .catch(() => setDepartmentPeople([]));
  }, [department, profile?.employeeNumber, user?.email]);
  const gender = String(profile?.gender || (user as any)?.gender || 'Male').toLowerCase() === 'female' ? 'Female' : 'Male';
  const isIntern = role === 'Intern';
  const myRequests = requests.filter(r => r.employeeId?.toLowerCase() === employeeId.toLowerCase() || r.employee?.toLowerCase() === employeeName.toLowerCase()).sort((a, b) => b.submittedOn.localeCompare(a.submittedOn));
  const policyFor = (type: string) => {
    const base = LEAVE_POLICIES.find(item => item.type.toLowerCase() === type.toLowerCase());
    const stored = policyRows.find(item => String(item.type).toLowerCase() === type.toLowerCase());
    return base ? { ...stored, ...base, type: base.type } : stored;
  };
  const typeLabel = (type: string) => {
    const policy = policyFor(type);
    if (!policy) return type;
    if (policy.allocationLabel) return `${policy.label} — ${policy.allocationLabel}`;
    if (policy.caseBased) return `${policy.label} — as approved`;
    const days = isIntern ? policy.internEntitlement : policy.entitlement;
    return `${policy.label} — ${days} day${days === 1 ? '' : 's'}`;
  };
  const standardTypes = getAvailableLeaveTypes(gender, isIntern);
  const customEmployeeTypes = isIntern ? [] : policyRows.filter(policy => !LEAVE_POLICIES.some(base => base.type.toLowerCase() === String(policy.type).toLowerCase()) && !['bereavement', 'study', 'surrogacy'].includes(String(policy.type).toLowerCase())).map(policy => policy.type);
  const leaveTypes = [...new Set([...standardTypes, ...customEmployeeTypes])];
  useEffect(() => {
    if (leaveTypes.length && !leaveTypes.includes(form.type)) setForm(current => ({ ...current, type: leaveTypes[0] }));
  }, [leaveTypes.join('|'), form.type]);
  const balances = leaveTypes.map(type => {
    const policy = policyFor(type) || LEAVE_POLICIES.find(p => p.type === type)!;
    const balance = computeEmployeeBalance(employeeId, type, isIntern, myRequests);
    const pending = myRequests.filter(r => r.type === type && ['Pending', 'Pending Review', 'HOD Approved', 'Pending HOS Approval', 'HOS Approved'].includes(r.status)).reduce((n, r) => n + r.days, 0);
    const entitlement = isIntern ? policy.internEntitlement : policy.entitlement;
    return { type, label: policy.label, entitlement, taken: balance.taken, pending, available: Math.max(0, entitlement - balance.taken - pending), color: policy.color, caseBased: policy.caseBased || false, allocationLabel: policy.allocationLabel || '' };
  });
  const minStartDate = getMinStartDate(form.type);
  const activePolicy = policyFor(form.type) || LEAVE_POLICIES.find(p => p.type === form.type);
  const dates = useMemo(() => ({ days: form.startDate && form.endDate ? (activePolicy?.daysMode === 'working' && !isIntern ? calculateWorkingDays(form.startDate, form.endDate) : calculateDays(form.startDate, form.endDate)) : 0 }), [form.startDate, form.endDate, form.type, isIntern, activePolicy?.daysMode]);
  const refFor = (request: LeaveRequest) => {
    if (request.reference) return request.reference;
    const year = new Date(request.submittedOn).getFullYear() || new Date().getFullYear();
    const yearRequests = myRequests.filter(x => new Date(x.submittedOn).getFullYear() === year).sort((a, b) => a.submittedOn.localeCompare(b.submittedOn));
    const ix = yearRequests.findIndex(x => x.id === request.id);
    return `LV/${year}/${String(Math.max(1, ix + 1)).padStart(5, '0')}`;
  };
  const downloadForm = (request: LeaveRequest) => {
    const previousAnnual = myRequests.filter(item => item.type === 'Annual' && ['Approved', 'HOS Approved'].includes(item.status) && item.endDate < request.startDate)
      .sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
    void downloadLeaveComputationForm({
      ...request,
      payrollNumber: request.payrollNumber || profile?.payrollNumber || profile?.employeeNumber || profile?.employeeId,
      position: request.position || profile?.position,
      dept: request.dept || profile?.dept,
      applicantLeaveAddress: request.applicantLeaveAddress || profile?.physicalAddress || profile?.postalAddress || profile?.address,
      contactWhileAway: request.contactWhileAway || profile?.phone || profile?.phoneNumber,
      previousLeaveFrom: request.previousLeaveFrom || previousAnnual?.startDate,
      previousLeaveTo: request.previousLeaveTo || previousAnnual?.endDate,
      bankName: profile?.bankName,
      bankBranch: profile?.bankBranch,
      bankAccount: profile?.bankAccount,
      salaryPaymentMethod: request.salaryPaymentMethod || (profile?.bankAccount ? 'bank' : undefined),
    }, undefined, employeeName);
  };
  const downloadComputationForm = (request: LeaveRequest) => {
    void downloadLeaveComputationSummaryForm(request, myRequests, employeeName);
  };
  const submit = async () => {
    setMessage(''); setMessageType('error');
    const missing: string[] = [];
    if (!form.startDate) missing.push('Start date');
    if (!form.endDate) missing.push('End date');
    if (!form.reason.trim()) missing.push('Reason');
    if (form.reliever === 'Other' && !form.relieverOther.trim()) missing.push('Reliever name');
    if (['Sick', 'Maternity', 'Adoption', 'Paternity'].includes(form.type) && !form.supportingDocumentName) missing.push('Supporting document');
    if (!form.applicantSignature) missing.push('Applicant signature');
    if (!form.salaryPaymentMethod) missing.push('Salary payment option');
    if (form.salaryPaymentMethod === 'address' && !form.salaryPaymentAddress.trim()) missing.push('Salary payment address');
    setMissingFields(missing);
    if (missing.length) { setMessage(`Missing required information: ${missing.join(', ')}.`); return; }
    if (!form.startDate || form.startDate < minStartDate || !form.endDate || form.endDate < form.startDate || !dates.days) { setMessage(`Choose valid leave dates. The earliest start date for this leave type is ${minStartDate}.`); return; }
    if (form.type === 'Maternity' && gender !== 'Female') { setMessage('Maternity leave is available to female applicants.'); return; }
    if (form.type === 'Paternity' && gender !== 'Male') { setMessage('Paternity leave is available to male applicants.'); return; }
    if (['Sick', 'Maternity', 'Adoption', 'Paternity'].includes(form.type) && !form.supportingDocumentName) { setMessage('A supporting document is required for this leave type.'); return; }
    if (form.reliever === 'Other' && !form.relieverOther.trim()) { setMessage('Enter the name of the reliever.'); return; }
    if (!form.applicantSignature) { setMessage('Please add your signature before submitting the application.'); return; }
    setSaving(true);
    try {
      const requestId = `LV-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      const payload = { id: requestId, employeeId, employeeName, applicantEmail: user?.email || profile?.email || null, dept: department, position: user?.position || role, employeeType: role === 'Intern' ? 'Intern' : 'Employee', requestorRole: role, gender, type: form.type, startDate: form.startDate, endDate: form.endDate, days: dates.days, status: role === 'HOD' ? 'HOD Approved' : 'Pending', reason: form.reason, submittedOn: new Date().toISOString(), dutyDelegate: form.reliever === 'Other' ? form.relieverOther.trim() : form.reliever || null, handoverNotes: form.handoverNotes, contactWhileAway: form.contactWhileAway, addressWhileAway: form.addressWhileAway, supportingDocumentName: form.supportingDocumentName, hasDocument: !!form.supportingDocumentName, payrollNumber: profile?.payrollNumber || profile?.employeeNumber || employeeId, applicantLeaveAddress: profile?.physicalAddress || profile?.address || profile?.postalAddress || '', applicantSignature: form.applicantSignature, salaryPaymentMethod: form.salaryPaymentMethod, salaryPaymentAddress: form.salaryPaymentMethod === 'address' ? form.salaryPaymentAddress.trim() : null };
      const response = await fetch('/api/leave', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const detail = [result?.error, result?.stage ? `while ${result.stage}` : '', result?.details].filter(Boolean).join(': ');
        throw new Error(detail || `Leave request failed (HTTP ${response.status}). Please try again or contact HR.`);
      }
      setForm({ type: 'Annual', startDate: '', endDate: '', reliever: '', relieverOther: '', handoverNotes: '', contactWhileAway: '', addressWhileAway: '', reason: '', supportingDocumentName: '', applicantSignature: '', salaryPaymentMethod: '', salaryPaymentAddress: '' });
      await refreshRequests(); setMessageType('success'); setMessage('Leave application submitted. Testing mode allows you to submit additional requests while other requests are pending or active.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to submit leave application.'); }
    finally { setSaving(false); }
  };

  if (!user) return null;
  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-bold text-gray-900">My leave</h1><p className="mt-1 text-sm text-gray-500">Leave period: Leave Year {new Date().getFullYear()}</p></div><button onClick={() => { setMessage(''); setMissingFields([]); setShowApply(true); }} className="rounded-lg bg-[#b22698] px-5 py-3 text-sm font-semibold text-white shadow-sm">Apply for leave</button></div>
    {message && !showApply && <div role="alert" className={`rounded-lg border px-4 py-3 text-sm font-medium ${messageType === 'success' ? 'border-green-200 bg-green-50 text-green-700' : 'border-red-200 bg-red-50 text-red-700'}`}>{message}</div>}
    {myRequests.filter(request => request.status === 'Pending Review' && request.reviewRequested).map(request => <div key={`review-${request.id}`} role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4"><div><p className="font-semibold text-amber-950">Leave application review requested</p><p className="mt-1 text-sm text-amber-900">{request.reviewComment || 'Please review and update your leave application.'}</p><p className="mt-1 text-xs text-amber-800">Requested by {request.reviewBy || 'your reviewer'}</p></div><Link href={`/leave/${encodeURIComponent(request.id)}`} className="rounded-lg bg-[#b22698] px-4 py-2 text-sm font-semibold text-white">Edit &amp; Resubmit</Link></div>)}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{balances.map(balance => <article key={balance.type} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><div className="text-sm font-semibold text-gray-600">{balance.label}</div><div className="mt-3 flex items-baseline gap-2"><strong className={`${balance.allocationLabel ? 'text-lg' : 'text-3xl'} text-gray-900`}>{balance.allocationLabel || (balance.caseBased ? 'By approval' : formatLeaveDays(balance.available))}</strong>{!balance.allocationLabel && !balance.caseBased && <span className="text-sm text-gray-500">of {formatLeaveDays(balance.entitlement)} days</span>}</div><p className="mt-2 text-xs text-gray-500">{formatLeaveDays(balance.pending)} pending · {formatLeaveDays(balance.taken)} taken</p>{!balance.allocationLabel && !balance.caseBased && <div className="mt-4 h-1.5 rounded-full bg-gray-100"><div className="h-full rounded-full" style={{ width: `${balance.entitlement ? Math.min(100, balance.available / balance.entitlement * 100) : 0}%`, background: balance.color }} /></div>}</article>)}</div>
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b px-5 py-4"><h2 className="font-semibold text-gray-900">Leave applications</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr>{['Reference', 'Type', 'Dates', 'Days', 'Status', 'Approver', ''].map(x => <th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{myRequests.length ? myRequests.map(request => <tr key={request.id} className="border-t"><td className="px-5 py-4 font-medium text-gray-900">{refFor(request)}</td><td className="px-5 py-4">{policyRows.find(p => p.type === request.type)?.label || request.type}</td><td className="px-5 py-4">{new Date(request.startDate).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})} – {new Date(request.endDate).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td><td className="px-5 py-4">{formatLeaveDays(request.days)}</td><td className="px-5 py-4"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{request.status}</span></td><td className="px-5 py-4">{request.hodApprovedBy || request.approvedBy || '—'}</td><td className="px-5 py-4"><div className="flex items-center gap-3 whitespace-nowrap"><Link href={`/leave/${encodeURIComponent(request.id)}`} className="font-semibold text-purple-700 hover:underline">{request.status === 'Pending Review' ? 'Review & Resubmit' : 'View'}</Link>{['HOS Approved', 'Approved'].includes(request.status) && <><button onClick={() => downloadForm(request)} className="font-semibold text-purple-700 hover:underline">Leave Application Form</button><button onClick={() => downloadComputationForm(request)} className="font-semibold text-purple-700 hover:underline">Computation Form</button></>}</div></td></tr>) : <tr><td colSpan={7} className="px-5 py-12 text-center text-gray-500">No leave applications for this period.</td></tr>}</tbody></table></div></section>
    {showApply && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
      <div className="sticky top-0 flex items-start justify-between bg-white px-6 py-5 border-b"><div><h2 className="text-xl font-bold text-gray-900">Apply for leave</h2><p className="mt-1 text-sm text-gray-500">Submit a leave request for approval.</p></div><button onClick={() => setShowApply(false)} aria-label="Close" className="text-2xl text-gray-500">×</button></div>
      <div className="space-y-6 p-6">{message && <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${messageType === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700'}`}>{message}{missingFields.length > 0 && <ul className="mt-1 list-inside list-disc">{missingFields.map(field => <li key={field}>{field} is missing</li>)}</ul>}</div>}<div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">Testing mode: you may submit multiple leave requests, including while another request is pending or active.</div><fieldset><legend className="mb-3 font-semibold text-gray-800">Leave details</legend><div className="grid gap-4 sm:grid-cols-3"><label className="text-sm">Leave type *<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as LeaveTypeKey })} className="mt-1 w-full rounded-lg border p-2.5">{leaveTypes.map(type => <option key={type} value={type}>{typeLabel(type)}</option>)}</select></label><label className="text-sm">Start date *<input type="date" min={minStartDate} value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label><label className="text-sm">End date *<input type="date" min={form.startDate || minStartDate} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label></div><p className="mt-2 text-xs text-gray-500">Start date must be at least 14 days ahead, except sick leave which may start today.</p>{dates.days > 0 && <p className="mt-3 text-sm text-purple-700">{formatLeaveDays(dates.days)} days requested</p>}</fieldset>
        <fieldset><legend className="mb-3 font-semibold text-gray-800">Cover and contact arrangements</legend><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Reliever<select value={form.reliever} onChange={e => setForm({ ...form, reliever: e.target.value, relieverOther: '' })} className="mt-1 w-full rounded-lg border p-2.5"><option value="">No reliever</option>{departmentPeople.map((person, index) => <option key={person.id || index} value={person.name || person.fullName}>{person.name || person.fullName}</option>)}<option value="Other">Other (enter name)</option></select><span className="mt-1 block text-xs text-gray-500">Colleagues in your department who can cover your duties.</span></label>{form.reliever === 'Other' && <label className="text-sm">Reliever name *<input value={form.relieverOther} onChange={e => setForm({ ...form, relieverOther: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label>}<label className="text-sm">Contact while away<input value={form.contactWhileAway} onChange={e => setForm({ ...form, contactWhileAway: e.target.value })} placeholder="Phone number" className="mt-1 w-full rounded-lg border p-2.5" /></label><label className="text-sm sm:col-span-2">Handover notes<textarea rows={2} value={form.handoverNotes} onChange={e => setForm({ ...form, handoverNotes: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label><label className="text-sm sm:col-span-2">Address while away<input value={form.addressWhileAway} onChange={e => setForm({ ...form, addressWhileAway: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label></div></fieldset>
        <label className="block text-sm">Reason<textarea rows={3} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="block text-sm">Supporting document<input type="file" onChange={e => setForm({ ...form, supportingDocumentName: e.target.files?.[0]?.name || '' })} className="mt-1 block w-full rounded-lg border p-2" /><span className="mt-1 block text-xs text-gray-500">Required for some leave types, e.g. sick leave.</span></label>
        <fieldset className="rounded-xl border p-4"><legend className="px-1 font-semibold text-gray-800">Salary payment instructions *</legend><p className="mb-3 text-sm text-gray-600">During the period of leave, my salary for the month should:</p><div className="space-y-3 text-sm"><label className="flex items-start gap-2"><input type="radio" name="salary-payment" checked={form.salaryPaymentMethod === 'bank'} onChange={() => setForm(current => ({ ...current, salaryPaymentMethod: 'bank', salaryPaymentAddress: '' }))} className="mt-1" /><span>Continue to be paid to my bank account{profile?.bankName || profile?.bankAccount ? <span className="block text-xs text-gray-500">{[profile.bankName, profile.bankBranch, profile.bankAccount].filter(Boolean).join(' · ')}</span> : null}</span></label><label className="flex items-start gap-2"><input type="radio" name="salary-payment" checked={form.salaryPaymentMethod === 'address'} onChange={() => setForm(current => ({ ...current, salaryPaymentMethod: 'address' }))} className="mt-1" /><span>Be paid at the following address</span></label>{form.salaryPaymentMethod === 'address' && <input aria-label="Salary payment address" value={form.salaryPaymentAddress} onChange={event => setForm(current => ({ ...current, salaryPaymentAddress: event.target.value }))} className="ml-6 w-[calc(100%-1.5rem)] rounded-lg border p-2.5" placeholder="Payment address" />}</div></fieldset>
        <SignaturePad label="Applicant signature" value={form.applicantSignature} onChange={applicantSignature => setForm(current => ({ ...current, applicantSignature }))} />
        <div className="rounded-xl bg-gray-50 p-4"><h3 className="font-semibold">Your leave balances</h3><div className="mt-3 grid gap-2 sm:grid-cols-2">{balances.map(b => <p key={b.type} className="text-sm text-gray-600">{b.label} <strong className="text-gray-900">{b.allocationLabel || `${formatLeaveDays(b.available)} available`}</strong></p>)}</div></div>
      </div><div className="sticky bottom-0 flex justify-end gap-3 border-t bg-white px-6 py-4"><button onClick={() => setShowApply(false)} className="rounded-lg border px-4 py-2.5 text-sm">Cancel</button><button disabled={saving} onClick={() => void submit()} className="rounded-lg bg-[#b22698] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Submitting…' : 'Submit application'}</button></div>
    </div></div>}
  </div>;
}
