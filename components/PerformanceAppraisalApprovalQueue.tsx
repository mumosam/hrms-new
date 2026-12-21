'use client';

import { useCallback, useEffect, useState } from 'react';
const safeJson = async (response: Response) => { const text = await response.text(); try { return text ? JSON.parse(text) : {}; } catch { return { error: text || `Request failed (${response.status})` }; } };

export default function PerformanceAppraisalApprovalQueue() {
  const [rows, setRows] = useState<any[]>([]);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => { const [submissionsResponse, appraisalsResponse] = await Promise.all([fetch('/api/performance/submissions?kind=appraisal'), fetch('/api/performance/appraisals')]); const data = await safeJson(submissionsResponse); const appraisals = await safeJson(appraisalsResponse); if (submissionsResponse.ok) setRows(Array.isArray(data) ? data.filter((row: any) => !row.employee?.isIntern && row.status === 'AppraisalSubmittedToHR').map((row: any) => ({ ...row, appraisal: Array.isArray(appraisals) ? appraisals.find((item: any) => item.employeeId === row.employeeId && item.status === 'SubmittedToHR') : null })) : []); else setNotice(data.error || 'Could not load appraisal approvals.'); }, []);
  useEffect(() => { void load(); }, [load]);
  const approve = async (row: any) => {
    setBusy(row.id); setNotice('');
    try { const response = await fetch(`/api/performance/submissions/${row.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'hr-approve' }) }); const data = await safeJson(response); if (!response.ok) throw new Error(data.error || 'Could not approve appraisal.'); setNotice(`${row.employee.fullName}'s appraisal approved.`); await load(); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Could not approve appraisal.'); }
    finally { setBusy(''); }
  };
  return <section className="space-y-4"><div><h2 className="text-lg font-semibold text-gray-900">Performance appraisal approvals</h2><p className="mt-1 text-sm text-gray-500">Final verification of HOD appraisals and recommendations.</p></div>{notice && <p role="status" className="rounded-lg bg-purple-50 p-3 text-sm text-purple-800">{notice}</p>}{!rows.length ? <div className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">No employee appraisals are awaiting HR approval.</div> : rows.map(row => <article key={row.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-semibold text-gray-900">{row.employee.fullName}</h3><p className="text-xs text-gray-500">{row.employee.position} · {row.employee.dept}</p><p className="mt-2 text-sm"><strong>HOD rating:</strong> {row.appraisal?.overallRating ?? '—'} / 5</p><p className="mt-1 text-sm text-gray-600"><strong>HOD comments:</strong> {row.appraisal?.hodComments || '—'}</p><p className="mt-1 text-sm text-gray-600"><strong>Recommendation:</strong> {row.appraisal?.hrRecommendation || '—'}</p></div><button disabled={busy === row.id} onClick={() => void approve(row)} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy === row.id ? 'Approving…' : 'Approve appraisal'}</button></div></article>)}</section>;
}
