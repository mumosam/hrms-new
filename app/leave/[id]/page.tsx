'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '../../../lib/authContext';
import { useLeaveStore } from '../../../lib/leaveStore';
import EmployeeLayout from '../../../components/EmployeeLayout';
import InternLayout from '../../../components/InternLayout';
import HODLayout from '../../../components/HODLayout';
import { computeEmployeeBalance, LEAVE_POLICIES, LeaveRequest, LeaveTypeKey } from '../../hr/leave/leaveData';
import { downloadLeaveComputationForm, downloadLeaveComputationSummaryForm } from '../../../lib/leaveComputationForm';
import LeaveReviewResubmissionForm from '../../../components/LeaveReviewResubmissionForm';

const fmt = (value?: string | null, _time = false) => value ? new Date(`${String(value).split('T')[0]}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export default function LeaveApplicationPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { requests, refreshRequests } = useLeaveStore();
  const [application, setApplication] = useState<any>(null);
  const [employeeProfile, setEmployeeProfile] = useState<any>(null);
  const [error, setError] = useState('');
  const [resubmissionMessage, setResubmissionMessage] = useState('');
  useEffect(() => {
    if (!params.id) return;
    fetch(`/api/leave/${encodeURIComponent(params.id)}`).then(async response => {
      if (!response.ok) throw new Error('Leave application not found.');
      setApplication(await response.json());
    }).catch(e => setError(e.message || 'Unable to load leave application.'));
  }, [params.id]);
  useEffect(() => {
    if (!application?.employeeId) return;
    fetch(`/api/employee/profile?employeeId=${encodeURIComponent(application.employeeId)}`).then(r => r.ok ? r.json() : {}).then(setEmployeeProfile).catch(() => setEmployeeProfile(null));
  }, [application?.employeeId]);
  if (!user) return null;
  const role = user.role?.toLowerCase();
  const backHref = role === 'intern' ? '/intern/leave' : role === 'hod' ? '/hod/own-leave' : '/employee/leave';
  const mine = requests.filter(r => r.employeeId?.toLowerCase() === (user.employeeId || user.id || '').toLowerCase() || r.employee?.toLowerCase() === user.name?.toLowerCase()).sort((a,b) => b.submittedOn.localeCompare(a.submittedOn));
  const idx = mine.findIndex(r => r.id === params.id);
  const dateYear = application?.submittedOn ? new Date(application.submittedOn).getFullYear() : new Date().getFullYear();
  const legacyYearRequests = mine.filter(r => new Date(r.submittedOn).getFullYear() === dateYear).sort((a,b) => a.submittedOn.localeCompare(b.submittedOn));
  const legacyIndex = legacyYearRequests.findIndex(r => r.id === params.id);
  const reference = application?.reference || (legacyIndex >= 0 ? `LV/${dateYear}/${String(legacyIndex + 1).padStart(5, '0')}` : application?.id);
  const downloadPdf = () => {
    if (!application) return;
    const previousAnnual = mine.filter(r => r.type === 'Annual' && ['Approved', 'HOS Approved'].includes(r.status) && r.endDate < application.startDate)
      .sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
    void downloadLeaveComputationForm({
      ...application,
      payrollNumber: application.payrollNumber || employeeProfile?.employeeNumber,
      position: application.position || employeeProfile?.position,
      dept: application.dept || employeeProfile?.dept,
      applicantLeaveAddress: application.applicantLeaveAddress || employeeProfile?.physicalAddress || employeeProfile?.postalAddress || employeeProfile?.address,
      contactWhileAway: application.contactWhileAway || employeeProfile?.phone || employeeProfile?.phoneNumber,
      previousLeaveFrom: application.previousLeaveFrom || previousAnnual?.startDate,
      previousLeaveTo: application.previousLeaveTo || previousAnnual?.endDate,
      bankName: employeeProfile?.bankName,
      bankBranch: employeeProfile?.bankBranch,
      bankAccount: employeeProfile?.bankAccount,
      salaryPaymentMethod: application.salaryPaymentMethod || (employeeProfile?.bankAccount ? 'bank' : undefined),
    }, undefined, application.employeeName);
  };
  const downloadComputationPdf = () => {
    if (!application) return;
    const previousAnnual = mine.filter(r => r.type === 'Annual' && ['Approved', 'HOS Approved'].includes(r.status) && r.endDate < application.startDate)
      .sort((a, b) => b.endDate.localeCompare(a.endDate))[0];
    void downloadLeaveComputationSummaryForm({
      ...application,
      employee: application.employeeName,
      payrollNumber: application.payrollNumber || employeeProfile?.payrollNumber || employeeProfile?.employeeNumber,
      position: application.position || employeeProfile?.position,
      dept: application.dept || employeeProfile?.dept,
      previousLeaveFrom: application.previousLeaveFrom || previousAnnual?.startDate,
      previousLeaveTo: application.previousLeaveTo || previousAnnual?.endDate,
    }, mine, application.employeeName);
  };
  const reqType = (application?.type || 'Annual') as LeaveTypeKey;
  const balance = application ? computeEmployeeBalance(application.employeeId, reqType, application.employeeType === 'Intern', requests) : null;
  const pending = application ? requests.filter(r => r.employeeId === application.employeeId && r.type === reqType && ['Pending', 'Pending Review', 'HOD Approved', 'Pending HOS Approval', 'HOS Approved'].includes(r.status)).reduce((n,r) => n+r.days, 0) : 0;
  const resumption = application?.endDate ? new Date(new Date(application.endDate).getTime() + 86400000).toISOString() : null;
  const body = <div className="mx-auto max-w-5xl space-y-5">
    <Link href={backHref} className="inline-flex items-center gap-2 text-sm font-medium text-purple-700 hover:underline">← Back</Link>
    {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    {!application && !error && <p className="p-6 text-gray-500">Loading application…</p>}
    {application && <>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><div><p className="text-sm text-gray-500">Leave application {reference}</p><h1 className="mt-1 text-2xl font-bold text-gray-900">{LEAVE_POLICIES.find(p => p.type === application.type)?.label || application.type}</h1></div><div className="flex items-center gap-3"><span className="rounded-full bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-700">{application.status}</span>{['HOS Approved', 'Approved'].includes(application.status) && <><button onClick={downloadPdf} className="rounded-lg border px-4 py-2 text-sm font-semibold text-purple-700">Leave Application Form</button><button onClick={downloadComputationPdf} className="rounded-lg border px-4 py-2 text-sm font-semibold text-purple-700">Computation Form</button></>}</div></header>
      {resubmissionMessage && <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-800">{resubmissionMessage}</div>}
      {application.status === 'Pending Review' && application.reviewRequested && <LeaveReviewResubmissionForm application={application} onSaved={updated => { setApplication(updated); setResubmissionMessage('Your revised leave application has been resubmitted for approval.'); void refreshRequests(); }} />}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><h2 className="font-semibold text-gray-900">Application details</h2><div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{[
        ['Employee', application.employeeName], ['Position', application.position], ['Department', application.dept], ['Supervisor', employeeProfile?.supervisorName || employeeProfile?.directSupervisor || '—'], ['Leave type', LEAVE_POLICIES.find(p => p.type === application.type)?.label || application.type], ['Start date', fmt(application.startDate)], ['End date', fmt(application.endDate)], ['Days requested', Number(application.days).toFixed(1)], ['Days approved', application.status === 'Approved' || application.status === 'HOS Approved' ? Number(application.days).toFixed(1) : '—'], ['Resumption date', fmt(resumption)], ['Actual return date', '—'], ['Submitted', fmt(application.submittedOn, true)], ['Reliever', application.dutyDelegate], ['Contact while away', application.contactWhileAway], ['Address while away', application.addressWhileAway], ['Supporting document', application.supportingDocumentName],
      ].map(([label,value]) => <div key={String(label)}><p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p><p className="mt-1 text-sm font-medium text-gray-900">{value || '—'}</p></div>)}</div><div className="mt-5 border-t pt-4"><p className="text-xs font-medium uppercase tracking-wide text-gray-500">Reason</p><p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">{application.reason || '—'}</p>{application.handoverNotes && <><p className="mt-4 text-xs font-medium uppercase tracking-wide text-gray-500">Handover notes</p><p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">{application.handoverNotes}</p></>}</div></section>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><h2 className="font-semibold text-gray-900">Approval trail</h2>{application.hodApprovedBy || application.hosApprovedBy || application.approvedBy || application.rejectedBy ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-xs uppercase text-gray-500"><th className="py-3">Step</th><th>Assigned to</th><th>Status</th><th>Actioned</th><th>Comments</th></tr></thead><tbody>{[["HOD",application.hodApprovedBy,application.hodApprovedOn,application.hosComment],["HOS",application.hosApprovedBy,application.hosApprovedOn,application.hosComment],["HR",application.approvedBy,application.approvedOn,application.rejectionReason]].filter(([,name])=>name).map(([step,name,date,comment])=><tr key={String(step)} className="border-b"><td className="py-3">{step}</td><td>{name}</td><td>{application.status}</td><td>{fmt(date as string,true)}</td><td>{comment || '—'}</td></tr>)}</tbody></table></div> : <p className="mt-3 text-sm text-gray-500">No approval workflow was started for this application.</p>}</section>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><div className="flex flex-wrap items-start justify-between"><div><h2 className="font-semibold text-gray-900">Balance snapshot</h2><p className="mt-1 text-sm text-gray-500">{LEAVE_POLICIES.find(p => p.type === reqType)?.label} — current period</p></div><span className="text-sm font-semibold text-purple-700">{balance?.entitlement ? Math.round(((balance.taken + pending) / balance.entitlement) * 100) : 0}% used</span></div><div className="mt-5 grid gap-5 sm:grid-cols-4">{[['Entitled',balance?.entitlement],['Taken',balance?.taken],['Pending',pending],['Available',Math.max(0,(balance?.remaining || 0)-pending)]].map(([label,value])=><div key={String(label)}><p className="text-xs uppercase text-gray-500">{label}</p><p className="mt-1 text-lg font-semibold">{Number(value || 0).toFixed(1)}</p></div>)}</div><div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-3">{[['Reference',reference],['Status',application.status],['Leave period',`Leave Year ${dateYear}`]].map(([label,value])=><div key={String(label)}><p className="text-xs uppercase text-gray-500">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>)}</div></section>
    </>}
  </div>;
  if (role === 'intern') return <InternLayout title="Leave application">{body}</InternLayout>;
  if (role === 'hod') return <HODLayout title="Leave application">{body}</HODLayout>;
  return <EmployeeLayout title="Leave application">{body}</EmployeeLayout>;
}
