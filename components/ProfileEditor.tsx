'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';

type Row = { label: string; value: unknown; key?: string; type?: string };
const dateText = (value: unknown) => value ? new Date(String(value)).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
const yearsBetween = (value: unknown) => {
  if (!value) return '—';
  const years = (Date.now() - new Date(String(value)).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return years >= 0 ? years.toFixed(2) : '—';
};
const valueText = (value: unknown) => value === null || value === undefined || value === '' ? '—' : String(value);

export default function ProfileEditor({ role }: { role: 'Intern' | 'Employee' | 'HOD' }) {
  const { user } = useAuth();
  const [record, setRecord] = useState<Record<string, any>>({});
  const [draft, setDraft] = useState<Record<string, any>>({});
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const load = async () => {
    if (!user) return;
    const query = `employeeId=${encodeURIComponent(user.employeeId || '')}&email=${encodeURIComponent(record.email || user.email || '')}`;
    try {
      const response = await fetch(`/api/employee/profile?${query}`);
      const data = response.ok ? await response.json() : {};
      setRecord(data || {});
      setDraft({ ...data, payrollNumber: data.payrollNumber || '', email: data.email || user.email || '', fullName: data.fullName || user.name || '', physicalAddress: data.physicalAddress || data.address || '', bankAccountNumber: data.bankAccountNumber || data.bankAccount || '' });
    } catch {
      setMessage('Could not load profile details.');
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [user]);

  const employment: Row[] = useMemo(() => [
    { label: 'Staff number', value: record.employeeNumber, key: 'employeeNumber' }, { label: 'Payroll Number (P/No.)', value: record.payrollNumber, key: 'payrollNumber' }, { label: 'Status', value: record.isActive === undefined ? '—' : record.isActive ? 'Active' : 'Inactive', key: 'isActive', type: 'boolean' },
    { label: 'Position', value: record.position || user?.position, key: 'position' }, { label: 'Department', value: record.dept || user?.dept, key: 'dept' },
    { label: 'Region', value: record.region, key: 'region' }, { label: 'Job grade', value: record.grade, key: 'grade' }, { label: 'Supervisor', value: record.supervisorName || record.directSupervisor, key: 'supervisorName' },
    { label: 'Employment type', value: record.employmentType, key: 'employmentType' }, { label: 'Hire date', value: dateText(record.joinDate), key: 'joinDate', type: 'date' },
    { label: 'Years of service', value: yearsBetween(record.joinDate) }, { label: 'Probation end date', value: dateText(record.probationEndDate), key: 'probationEndDate', type: 'date' },
    { label: 'Confirmation date', value: dateText(record.confirmationDate), key: 'confirmationDate', type: 'date' }, { label: 'Duty station', value: record.dutyStation, key: 'dutyStation' }, { label: 'Work schedule', value: record.workSchedule, key: 'workSchedule' },
  ], [record, user]);
  const particulars: Row[] = [
    { label: 'Full name', value: record.fullName || user?.name, key: 'fullName' }, { label: 'Gender', value: record.gender || user?.gender, key: 'gender' },
    { label: 'Date of birth', value: dateText(record.dob), key: 'dob', type: 'date' }, { label: 'Age', value: record.dob ? Math.floor((Date.now() - new Date(record.dob).getTime()) / 31557600000) : '—' },
    { label: 'Marital status', value: record.maritalStatus, key: 'maritalStatus' }, { label: 'Nationality', value: record.nationality, key: 'nationality' },
    { label: 'National ID', value: record.nationalId, key: 'nationalId' }, { label: 'Passport number', value: record.passportNumber, key: 'passportNumber' },
    { label: 'Religion', value: record.religion, key: 'religion' }, { label: 'Disability or access needs', value: record.disability, key: 'disability' },
  ];
  const contacts: Row[] = [
    { label: 'Work email', value: record.email || user?.email, key: 'email', type: 'email' }, { label: 'Personal email', value: record.personalEmail, key: 'personalEmail', type: 'email' },
    { label: 'Phone', value: record.phone, key: 'phone', type: 'tel' }, { label: 'Alternate phone', value: record.alternatePhone, key: 'alternatePhone', type: 'tel' },
    { label: 'Postal address', value: record.postalAddress, key: 'postalAddress' }, { label: 'Physical address', value: record.physicalAddress || record.address, key: 'physicalAddress' },
  ];
  const save = async (section: string, keys: string[]) => {
    setSaving(true); setMessage('');
    try {
      const changes = Object.fromEntries(keys.map(key => [key, draft[key] ?? null]));
      const response = await fetch('/api/employee/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId: user?.employeeId, email: user?.email, ...changes }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save changes.');
      setEditingSection(null); setMessage(`${section} saved successfully.`); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to save changes.'); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="p-8 text-center text-gray-500">Loading profile…</div>;
  if (!user) return null;

  const section = (title: string, rows: Row[], subtitle?: string) => {
    const isEditing = editingSection === title;
    const keys = rows.map(row => row.key).filter((key): key is string => Boolean(key));
    return <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm" key={title}>
      <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-gray-900">{title}</h2>{subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}</div>
        {isEditing ? <div className="flex gap-2"><button type="button" onClick={() => { setDraft({ ...record }); setEditingSection(null); }} className="rounded-lg border px-3 py-2 text-sm">Cancel</button><button type="button" disabled={saving} onClick={() => void save(title, keys)} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button></div>
          : <button type="button" onClick={() => { setDraft({ ...record }); setEditingSection(title); }} className="rounded-lg border border-purple-200 px-3 py-2 text-sm font-medium text-purple-700">Edit</button>}</div>
      <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{rows.map(row => <div key={row.label}>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{row.label}</p>
        {isEditing && row.key ? row.type === 'boolean' ? <select value={String(Boolean(draft[row.key]))} onChange={e => setDraft({ ...draft, [row.key!]: e.target.value === 'true' })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"><option value="true">Active</option><option value="false">Inactive</option></select> : <input type={row.type || 'text'} value={row.type === 'date' ? (draft[row.key]?.slice?.(0, 10) || '') : (draft[row.key] ?? '')} onChange={e => setDraft({ ...draft, [row.key!]: e.target.value })} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-purple-600 focus:outline-none" />
          : <p className="mt-1 break-words text-sm font-medium text-gray-900">{valueText(row.value)}</p>}
      </div>)}</div>
    </section>;
  };

  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"><h1 className="text-2xl font-bold text-gray-900">My profile</h1><p className="mt-1 text-sm text-gray-500">Your personal record as held by HR.</p><div className="mt-5 flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-100 font-bold text-purple-800">{(user.name || role).split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase()}</div><div><p className="font-semibold text-gray-900">{user.name}</p><p className="text-sm text-gray-500">{role}</p></div></div></header>
    {section('Employment', employment)}
    {section('Personal particulars', particulars)}
    {section('Contact details', contacts)}
    {message && <div role="status" className="rounded-lg bg-purple-50 px-4 py-3 text-sm text-purple-800">{message}</div>}
  </div>;
}
