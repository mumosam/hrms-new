'use client';

import { useCallback, useEffect, useState } from 'react';

export default function HOSSupervisionPanel() {
  const [rows, setRows] = useState<any[]>([]);
  const [comment, setComment] = useState('');
  const [selected, setSelected] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    const response = await fetch('/api/performance/submissions?kind=supervised');
    const data = await response.json().catch(() => []);
    if (!response.ok) throw new Error(data?.error || 'Could not load HOD and HR submissions.');
    setRows(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => { void load().catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load submissions.')); }, [load]);

  const review = async (id: string, action: 'approve' | 'request-review') => {
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(`/api/performance/submissions/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, comment }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update the submission.');
      setComment('');
      setSelected('');
      setNotice(action === 'approve' ? 'Performance approved.' : 'Returned to the officer for review.');
      await load();
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : 'Could not update the submission.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="space-y-4">
    <div>
      <h3 className="text-lg font-semibold text-gray-900">Supervisor Evaluation</h3>
      <p className="mt-1 text-sm text-gray-500">HOD and HR performance plans and reports are submitted here. Interns and employees remain supervised by their HOD.</p>
    </div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-purple-50 p-3 text-sm text-purple-800">{notice}</p>}
    {!rows.length && !error ? <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">No HOD or HR performance is awaiting your review.</p> : <div className="overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#801b70] text-white"><tr>{['Officer', 'Department', 'Stage', 'Status', 'Submitted', 'Review'].map(label => <th key={label} className="px-3 py-2">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.id} className="border-b align-top">
          <td className="px-3 py-3"><p className="font-medium">{row.employee?.fullName}</p><p className="text-xs text-gray-500">{row.employee?.position}</p></td>
          <td className="px-3 py-3">{row.employee?.dept || '—'}</td>
          <td className="px-3 py-3 capitalize">{row.stage}</td>
          <td className="px-3 py-3">{row.status}</td>
          <td className="px-3 py-3">{row.submittedAt ? new Date(row.submittedAt).toLocaleDateString('en-GB') : '—'}</td>
          <td className="px-3 py-3">{row.status === 'VisibleToSupervisor' ? <span className="text-xs text-gray-600">Saved and visible. No submission is required.</span> : selected === row.id ? <div className="space-y-2"><textarea rows={2} value={comment} onChange={event => setComment(event.target.value)} placeholder="Review note, required when returning" className="w-full rounded border p-2 text-xs" /><div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void review(row.id, 'approve')} className="rounded bg-green-700 px-2 py-1 text-xs font-semibold text-white">Approve</button><button type="button" disabled={busy} onClick={() => void review(row.id, 'request-review')} className="rounded border px-2 py-1 text-xs">Return</button></div></div> : <button type="button" onClick={() => { setSelected(row.id); setComment(row.reviewComment || ''); }} className="rounded border px-2 py-1 text-xs text-purple-700">Review</button>}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
