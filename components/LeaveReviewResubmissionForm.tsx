'use client';

import { useMemo, useState } from 'react';
import SignaturePad from './SignaturePad';
import { calculateLeaveDays, formatLeaveDays, LeaveTypeKey } from '../app/hr/leave/leaveData';

type Props = {
  application: any;
  onSaved: (updated: any) => void;
};

export default function LeaveReviewResubmissionForm({ application, onSaved }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState(() => ({
    startDate: String(application.reviewNewStart || application.startDate || '').slice(0, 10),
    endDate: String(application.reviewNewEnd || application.endDate || '').slice(0, 10),
    dutyDelegate: application.dutyDelegate || '',
    handoverNotes: application.handoverNotes || '',
    contactWhileAway: application.contactWhileAway || '',
    addressWhileAway: application.addressWhileAway || '',
    reason: application.reason || '',
    supportingDocumentName: application.supportingDocumentName || '',
    applicantSignature: application.applicantSignature || '',
    salaryPaymentMethod: application.salaryPaymentMethod || '',
    salaryPaymentAddress: application.salaryPaymentAddress || '',
    salaryPaymentStation: application.salaryPaymentStation || '',
  }));
  const days = useMemo(() => form.startDate && form.endDate
    ? calculateLeaveDays(form.startDate, form.endDate, application.type as LeaveTypeKey, application.employeeType === 'Intern')
    : 0, [form.startDate, form.endDate, application.type, application.employeeType]);

  const submit = async () => {
    setError(''); setSuccess('');
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) { setError('Enter a valid start and end date.'); return; }
    if (!form.reason.trim()) { setError('Reason is required.'); return; }
    if (!form.applicantSignature) { setError('Applicant signature is required.'); return; }
    if (!form.salaryPaymentMethod) { setError('Select a salary payment option.'); return; }
    if (form.salaryPaymentMethod === 'address' && !form.salaryPaymentAddress.trim()) { setError('Enter the salary payment address.'); return; }
    if (form.salaryPaymentMethod === 'payroll' && !form.salaryPaymentStation.trim()) { setError('Enter the payroll station.'); return; }
    if (['Sick', 'Maternity', 'Paternity', 'Adoption'].includes(application.type) && !form.supportingDocumentName) { setError('A supporting document is required for this leave type.'); return; }
    if (days <= 0) { setError('The selected dates do not contain any eligible leave days.'); return; }
    setSaving(true);
    try {
      const response = await fetch(`/api/leave/${encodeURIComponent(application.id)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, days }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error || result?.details || `Resubmission failed (HTTP ${response.status}).`);
      onSaved(result);
      setSuccess('Your revised leave application has been resubmitted for approval.');
      setOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to resubmit your application.'); }
    finally { setSaving(false); }
  };

  return <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
    <h2 className="font-semibold text-amber-950">Review requested by {application.reviewBy || 'your reviewer'}</h2>
    <p className="mt-2 whitespace-pre-wrap text-sm text-amber-900">{application.reviewComment || 'Please review and update your leave application.'}</p>
    {success && <p role="status" className="mt-3 rounded-lg bg-green-100 px-3 py-2 text-sm text-green-800">{success}</p>}
    {!open && application.status === 'Pending Review' && <button onClick={() => { setError(''); setOpen(true); }} className="mt-4 rounded-lg bg-[#b22698] px-4 py-2.5 text-sm font-semibold text-white">Edit &amp; Resubmit</button>}
    {open && <div className="mt-5 space-y-5 rounded-xl border border-amber-200 bg-white p-4 sm:p-5">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <h3 className="font-semibold text-gray-900">Edit leave application</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Start date *<input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm">End date *<input type="date" min={form.startDate || undefined} value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm sm:col-span-2">Reliever<input value={form.dutyDelegate} onChange={e => setForm(f => ({ ...f, dutyDelegate: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm sm:col-span-2">Handover notes<textarea rows={3} value={form.handoverNotes} onChange={e => setForm(f => ({ ...f, handoverNotes: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm">Contact while away<input value={form.contactWhileAway} onChange={e => setForm(f => ({ ...f, contactWhileAway: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm">Address while away<input value={form.addressWhileAway} onChange={e => setForm(f => ({ ...f, addressWhileAway: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm sm:col-span-2">Reason *<textarea rows={3} value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} className="mt-1 w-full rounded-lg border p-2.5" /></label>
        <label className="text-sm sm:col-span-2">Supporting document<input type="file" onChange={e => setForm(f => ({ ...f, supportingDocumentName: e.target.files?.[0]?.name || '' }))} className="mt-1 block w-full rounded-lg border p-2" /><span className="mt-1 block text-xs text-gray-500">{form.supportingDocumentName || 'No file selected'} · Required for some leave types.</span></label>
      </div>
      <fieldset className="rounded-lg border p-4"><legend className="px-1 text-sm font-semibold">Salary payment instructions *</legend><div className="space-y-3 text-sm">
        <label className="flex gap-2"><input type="radio" name={`salary-${application.id}`} checked={form.salaryPaymentMethod === 'bank'} onChange={() => setForm(f => ({ ...f, salaryPaymentMethod: 'bank', salaryPaymentAddress: '', salaryPaymentStation: '' }))} />Continue to bank account</label>
        <label className="flex gap-2"><input type="radio" name={`salary-${application.id}`} checked={form.salaryPaymentMethod === 'address'} onChange={() => setForm(f => ({ ...f, salaryPaymentMethod: 'address', salaryPaymentStation: '' }))} />Pay at the following address</label>
        {form.salaryPaymentMethod === 'address' && <input aria-label="Salary payment address" value={form.salaryPaymentAddress} onChange={e => setForm(f => ({ ...f, salaryPaymentAddress: e.target.value }))} className="w-full rounded-lg border p-2.5" />}
        <label className="flex gap-2"><input type="radio" name={`salary-${application.id}`} checked={form.salaryPaymentMethod === 'payroll'} onChange={() => setForm(f => ({ ...f, salaryPaymentMethod: 'payroll', salaryPaymentAddress: '' }))} />Include in payroll for this station</label>
        {form.salaryPaymentMethod === 'payroll' && <input aria-label="Payroll station" value={form.salaryPaymentStation} onChange={e => setForm(f => ({ ...f, salaryPaymentStation: e.target.value }))} className="w-full rounded-lg border p-2.5" />}
      </div></fieldset>
      <SignaturePad label="Applicant signature *" value={form.applicantSignature} onChange={applicantSignature => setForm(f => ({ ...f, applicantSignature }))} />
      <p className="text-sm font-medium text-purple-800">Revised duration: {formatLeaveDays(days)} day(s)</p>
      <div className="flex justify-end gap-2"><button onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button disabled={saving} onClick={() => void submit()} className="rounded-lg bg-[#b22698] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Submitting…' : 'Resubmit for approval'}</button></div>
    </div>}
  </section>;
}
