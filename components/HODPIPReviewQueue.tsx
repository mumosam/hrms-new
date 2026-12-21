'use client';
import { useEffect, useState } from 'react';

type PIP = { id: string; employeeName: string; dept: string; appraisalPeriod: string; status: string; detailsJson?: string; improvementAreas?: string[]; actionPlan?: string };

export default function HODPIPReviewQueue() {
  const [rows, setRows] = useState<PIP[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const load = async () => {
    const response = await fetch('/api/performance/pips?status=SubmittedToHOD');
    if (!response.ok) return;
    const data = await response.json();
    setRows(Array.isArray(data) ? data : []);
  };
  useEffect(() => { void load(); }, []);
  const act = async (pip: PIP, reviewAction: 'approve' | 'request-review') => {
    setBusy(pip.id); setNotice('');
    try {
      const response = await fetch(`/api/performance/pips/${pip.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reviewAction, reviewComment: comments[pip.id] || '' }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update the PIP.');
      setRows(current => current.filter(row => row.id !== pip.id));
      setNotice(reviewAction === 'approve' ? 'PIP approved and sent back to the applicant.' : 'PIP returned to the applicant for review.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not update the PIP.'); }
    finally { setBusy(''); }
  };
  return <section className="rounded-xl border border-purple-200 bg-white p-5 shadow-sm"><h3 className="font-semibold text-gray-900">PIP submissions awaiting HOD review</h3><p className="mt-1 text-sm text-gray-500">Review plans completed by employees and interns. Approve them or return them with requested changes.</p>{notice && <p role="status" className="mt-3 rounded-lg bg-purple-50 p-3 text-sm text-purple-800">{notice}</p>}{!rows.length ? <p className="mt-4 text-sm text-gray-500">No completed PIPs are awaiting review.</p> : <div className="mt-4 space-y-4">{rows.map(pip => { let details: Record<string, string> = {}; try { details = JSON.parse(pip.detailsJson || '{}'); } catch { /* Ignore malformed legacy details. */ } return <article key={pip.id} className="rounded-xl border p-4"><h4 className="font-semibold text-gray-900">{pip.employeeName}</h4><p className="text-sm text-gray-500">{pip.dept} · {pip.appraisalPeriod}</p><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{Object.entries(details).map(([key, value]) => <div key={key}><dt className="font-medium text-gray-600">{key}</dt><dd className="whitespace-pre-wrap text-gray-800">{value || '—'}</dd></div>)}</dl><p className="mt-3 text-sm"><strong>Action plan:</strong> {pip.actionPlan || '—'}</p><label className="mt-3 block text-sm font-medium text-gray-700">Comments (required if requesting review)<textarea value={comments[pip.id] || ''} onChange={event => setComments(current => ({ ...current, [pip.id]: event.target.value }))} rows={2} className="mt-1 w-full rounded-lg border p-2" /></label><div className="mt-3 flex justify-end gap-2"><button disabled={busy === pip.id} onClick={() => void act(pip, 'request-review')} className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-800 disabled:opacity-50">Request Review</button><button disabled={busy === pip.id} onClick={() => void act(pip, 'approve')} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy === pip.id ? 'Saving…' : 'Approve PIP'}</button></div></article>; })}</div>}</section>;
}
