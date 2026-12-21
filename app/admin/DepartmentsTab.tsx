'use client';

import { useEffect, useState } from 'react';

type Department = { id: string; name: string; code: string; hod?: { name: string; email: string } | null };
type HodUser = { id: string; name: string; email: string; role: string };

export default function DepartmentsTab() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [hods, setHods] = useState<HodUser[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [hodUserId, setHodUserId] = useState('');
  const [hodName, setHodName] = useState('');
  const [hodEmail, setHodEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [departmentResponse, userResponse] = await Promise.all([fetch('/api/admin/departments'), fetch('/api/admin/users')]);
    const departmentData = departmentResponse.ok ? await departmentResponse.json() : [];
    const userData = userResponse.ok ? await userResponse.json() : [];
    setDepartments(Array.isArray(departmentData) ? departmentData : []);
    const rows = Array.isArray(userData) ? userData : Array.isArray(userData?.users) ? userData.users : [];
    setHods(rows.filter((user: HodUser) => String(user.role || '').toLowerCase() === 'hod'));
  };
  useEffect(() => { void load().catch(() => {}); }, []);

  const save = async () => {
    if (!name.trim()) { setNotice('Enter the department name.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/admin/departments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), code: code.trim() || name.trim(), hodUserId: hodUserId || undefined, hodName: hodUserId ? undefined : hodName.trim(), hodEmail: hodUserId ? undefined : hodEmail.trim() }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save the department.');
      setName(''); setCode(''); setHodUserId(''); setHodName(''); setHodEmail('');
      setNotice(hodUserId || hodName ? 'Department saved and the HOD has been allocated.' : 'Department saved.');
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the department.'); }
    finally { setBusy(false); }
  };

  return <div className="space-y-4">
    <div className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-2">
      <label className="text-sm">Department name<input value={name} onChange={event => setName(event.target.value)} className="mt-1 w-full rounded border px-3 py-2" /></label>
      <label className="text-sm">Code<input value={code} onChange={event => setCode(event.target.value)} className="mt-1 w-full rounded border px-3 py-2" /></label>
      <label className="text-sm">Existing HOD<select value={hodUserId} onChange={event => setHodUserId(event.target.value)} className="mt-1 w-full rounded border bg-white px-3 py-2"><option value="">Allocate a new HOD</option>{hods.map(hod => <option key={hod.id} value={hod.id}>{hod.name}</option>)}</select></label>
      {!hodUserId && <><label className="text-sm">HOD name<input value={hodName} onChange={event => setHodName(event.target.value)} className="mt-1 w-full rounded border px-3 py-2" placeholder="Dr. Annie Njau" /></label><label className="text-sm md:col-span-2">HOD email<input value={hodEmail} onChange={event => setHodEmail(event.target.value)} className="mt-1 w-full rounded border px-3 py-2" /></label></>}
      <div className="md:col-span-2"><button type="button" disabled={busy} onClick={() => void save()} className="rounded bg-[#801b70] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save department'}</button></div>
    </div>
    {notice && <p className="text-sm text-[#801b70]">{notice}</p>}
    <table className="w-full border-collapse bg-white text-left text-sm"><thead className="bg-gray-100"><tr>{['Department', 'Code', 'HOD in charge'].map(label => <th key={label} className="border px-3 py-2">{label}</th>)}</tr></thead>
      <tbody>{departments.map(department => <tr key={department.id}><td className="border px-3 py-2">{department.name}</td><td className="border px-3 py-2">{department.code}</td><td className="border px-3 py-2">{department.hod?.name || ''}</td></tr>)}</tbody>
    </table>
  </div>;
}
