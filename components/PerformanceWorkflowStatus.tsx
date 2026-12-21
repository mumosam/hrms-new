'use client';

import { useCallback, useEffect, useState } from 'react';
import { formatDateOnly } from '../lib/dateOnly';

const label: Record<string, string> = {
  SubmittedToHOD: 'Awaiting HOD review', ReviewRequested: 'Review requested', PlanningApproved: 'Workplan approved',
  ReportApproved: 'Report verified · HOD appraisal due', AppraisalSubmittedToHR: 'Awaiting HR final approval',
  InternAppraisalSubmitted: 'Awaiting HR final approval', ApprovedByHR: 'Final appraisal approved', Completed: 'Cycle complete',
  ApprovedToHR: 'Forwarded to HR', SubmittedToHR: 'Submitted to HR',
};

export default function PerformanceWorkflowStatus() {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const response = await fetch('/api/performance/submissions');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load performance workflow status.');
    setRows(Array.isArray(data) ? data : []);
  }, []);
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : 'Could not load performance workflow status.')); }, [load]);
  return <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="font-semibold text-gray-900">Appraisal progress and recommendations</h3><p className="mt-1 text-sm text-gray-500">HOD verification and HR approval status for your submissions.</p>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}{!rows.length && !error ? <p className="mt-4 text-sm text-gray-500">No performance submissions yet.</p> : <div className="mt-3 divide-y">{rows.map(row => <article key={row.id} className="py-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium text-gray-900">{row.stage === 'planning' ? 'Performance Planning' : 'Performance Monitoring & Reporting'}</p><span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-800">{label[row.status] || row.status}</span></div><p className="mt-1 text-xs text-gray-500">Submitted {formatDateOnly(row.submittedAt)}</p>{row.reviewComment && <p className="mt-2 whitespace-pre-wrap text-sm text-amber-800">HOD feedback: {row.reviewComment}</p>}</article>)}</div>}</section>;
}
