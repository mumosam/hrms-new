'use client';

import { useCallback, useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { useAuth } from '../lib/authContext';

export default function EmployeeAppraisalRecords() {
  const { user } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [error, setError] = useState('');
  const employeeId = user?.employeeId || user?.id || '';
  const load = useCallback(async () => {
    if (!employeeId) return;
    const response = await fetch(`/api/performance/appraisals?employeeId=${encodeURIComponent(employeeId)}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not load appraisal records.');
    setRecords(Array.isArray(result) ? result.filter((item: any) => ['SubmittedToHR', 'ApprovedByHR'].includes(item.status)) : []);
  }, [employeeId]);
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : 'Could not load appraisal records.')); }, [load]);
  const download = async (record: any) => {
    const pdf = new jsPDF();
    pdf.setFontSize(18); pdf.text('Performance Appraisal Record', 15, 20);
    pdf.setFontSize(11);
    const rows = [
      `Employee: ${user?.name || '—'}`, `Period: ${record.period || '—'}`, `Rating: ${record.overallRating ?? '—'} / 5`,
      `HOD: ${record.supervisor || '—'}`, `HOD comments: ${record.hodComments || '—'}`, `HR recommendation: ${record.hrRecommendation || '—'}`,
    ];
    const detailResponse = await fetch('/api/performance/employee-detail');
    if (detailResponse.ok) {
      const detail = await detailResponse.json();
      rows.push('', 'SUPPORTING PERFORMANCE REPORT');
      (detail.workPlans || []).forEach((plan: any) => {
        let report: any = {}; try { report = JSON.parse(plan.reportJson || '{}'); } catch { report = {}; }
        rows.push(`Workplan: ${plan.title || plan.objective}`, `Objective: ${plan.objective || '—'}`, `Activities: ${plan.specificActivities || '—'}`, `Completed activities: ${report.completedActivities || '—'}`, `Actual achievements: ${report.actualAchievements || '—'}`, `Challenges: ${report.challenges || '—'}`, `Evidence: ${report.supportingEvidence || '—'}`);
      });
      (detail.quarterlyTargets || []).forEach((target: any) => {
        let report: any = {}; try { report = JSON.parse(target.detailsJson || '{}'); } catch { report = {}; }
        rows.push(`Quarterly target: ${target.title}`, `Target: ${target.target || '—'}`, `Actual achievement: ${report.actualAchievement || '—'}`, `Challenges: ${report.challenges || '—'}`, `Evidence: ${report.supportingEvidence || '—'}`);
      });
    }
    let y = 35;
    for (const row of rows) { const lines = pdf.splitTextToSize(row, 175); if (y + lines.length * 6 > 280) { pdf.addPage(); y = 18; } pdf.text(lines, 15, y); y += lines.length * 6 + 3; }
    pdf.save(`performance-appraisal-${String(record.period || 'record').replace(/[^a-z0-9-]/gi, '-')}.pdf`);
  };
  return <section className="space-y-4">
    <div><h3 className="text-lg font-semibold text-gray-900">Appraisals &amp; Recommendations</h3><p className="mt-1 text-sm text-gray-500">View and download appraisals completed by your HOD and recommendations sent to HR. HR-approved records are marked.</p></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {!records.length && !error ? <p className="rounded-xl border bg-white p-8 text-center text-sm text-gray-500">Your HOD’s appraisal and recommendations will appear here after submission.</p> : records.map(record => <article key={record.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h4 className="font-semibold text-gray-900">{record.period}</h4><p className="mt-1 text-sm text-gray-600">Rating: {record.overallRating ?? '—'} / 5 · {record.status === 'ApprovedByHR' ? 'Approved by HR' : 'Submitted by HOD to HR'}</p><p className="mt-2 text-sm text-gray-600">HOD comments: {record.hodComments || '—'}</p><p className="mt-1 text-sm text-gray-600">HOD recommendation to HR: {record.hrRecommendation || '—'}</p></div><div className="flex gap-2"><button onClick={() => setSelected(record)} className="rounded-lg border px-3 py-2 text-sm">View</button><button onClick={() => download(record)} className="rounded-lg bg-purple-700 px-3 py-2 text-sm font-semibold text-white">Download PDF</button></div></div></article>)}
    {selected && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4"><div className="mx-auto mt-12 max-w-2xl rounded-2xl bg-white p-6 shadow-xl"><div className="flex justify-between"><h4 className="text-xl font-semibold">{selected.period}</h4><button onClick={() => setSelected(null)} className="rounded border px-3 py-1">Close</button></div><dl className="mt-5 space-y-3 text-sm"><div><dt className="font-semibold">Performance rating</dt><dd>{selected.overallRating ?? '—'} / 5</dd></div><div><dt className="font-semibold">HOD comments</dt><dd className="whitespace-pre-wrap">{selected.hodComments || '—'}</dd></div><div><dt className="font-semibold">HR recommendations</dt><dd className="whitespace-pre-wrap">{selected.hrRecommendation || '—'}</dd></div></dl><button onClick={() => download(selected)} className="mt-5 rounded-lg bg-purple-700 px-4 py-2 text-sm font-semibold text-white">Download PDF</button></div></div>}
  </section>;
}
