'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';
import SignatureLines from './SignatureLines';
import { signatureBlockHtml } from '../lib/signatureBlock';
import { downloadExcel, downloadPdf, downloadWord, printDocument } from '../lib/uwezoDocument';

const currentFY = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const cell = 'border border-gray-300 px-3 py-2 align-top';
const showDate = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '—';

export default function WorkPlanReportPanel() {
  const { user } = useAuth();
  const [record, setRecord] = useState<any>(null);
  const [objectives, setObjectives] = useState<any[]>([]);
  const [financialYear, setFinancialYear] = useState(currentFY());
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [signoff, setSignoff] = useState<any>(null);
  const fy = `${financialYear}/${financialYear + 1}`;
  const plans = useMemo(() => (record?.workPlans || []).filter((plan: any) => {
    if (plan.financialYear) return plan.financialYear === fy;
    if (plan.startDate) { const date = new Date(plan.startDate); return date >= new Date(financialYear, 6, 1) && date < new Date(financialYear + 1, 6, 1); }
    return !plan.year || Number(plan.year) === financialYear;
  }), [record, fy, financialYear]);
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetch('/api/performance/employee-detail').then(r => r.ok ? r.json() : null),
      fetch(`/api/performance/department-targets?dept=${encodeURIComponent(user?.dept || '')}`).then(r => r.ok ? r.json() : []),
    ]).then(([details, goals]) => {
      if (cancelled) return;
      if (!details?.employee) throw new Error('Could not load your work plan details.');
      setRecord(details); setObjectives(Array.isArray(goals) ? goals : []); setLoaded(true);
    }).catch(cause => { if (!cancelled) { setError(cause instanceof Error ? cause.message : 'Could not load work plan.'); setLoaded(true); } });
    return () => { cancelled = true; };
  }, [user?.dept]);

  useEffect(() => {
    void fetch(`/api/performance/signoffs?document=appraisee&financialYear=${encodeURIComponent(fy)}`).then(response => response.ok ? response.json() : null).then(setSignoff).catch(() => setSignoff(null));
  }, [fy]);

  const reportBody = () => {
    const tableRows = plans.map((plan: any) => `<tr><td>${objectives.find(item => item.id === plan.linkedTargetId)?.title || plan.objective || ''}</td><td>${plan.target || plan.annualTargets || ''}</td><td>${plan.specificActivities || ''}</td><td>${plan.performanceIndicators || ''}</td><td>${plan.requiredResources || ''}</td><td>${showDate(plan.startDate)} – ${showDate(plan.dueDate)}</td></tr>`).join('');
    return `<h2>ANNUAL WORK PLAN</h2><p>Financial Year: ${fy}</p><p>${record?.employee?.fullName || user?.name || ''} | P/No: ${record?.employee?.payrollNumber || record?.employee?.employeeNumber || ''} | ${record?.employee?.position || ''}</p><table><thead><tr><th>Departmental / Unit Objective</th><th>Individual Performance Target</th><th>Specific Tasks / Activities</th><th>Performance Indicators</th><th>Resources Required</th><th>Timelines</th></tr></thead><tbody>${tableRows}</tbody></table>${signatureBlockHtml(record?.employee?.fullName || user?.name || '', record?.departmentHead?.name || '', signoff)}`;
  };
  const exportPdf = () => void downloadPdf('Annual Work Plan', reportBody(), `work-plan-${fy.replace('/', '-')}.pdf`);
  const exportWord = () => downloadWord('Annual Work Plan', reportBody(), `work-plan-${fy.replace('/', '-')}.doc`);
  const exportExcel = () => downloadExcel('Annual Work Plan', [['Departmental / Unit Objective', 'Individual Performance Target', 'Specific Tasks / Activities', 'Performance Indicators', 'Resources Required', 'Start Date', 'End Date'], ...plans.map((plan: any) => [objectives.find(item => item.id === plan.linkedTargetId)?.title || plan.objective || '', plan.target || plan.annualTargets || '', plan.specificActivities || '', plan.performanceIndicators || '', plan.requiredResources || '', showDate(plan.startDate), showDate(plan.dueDate)])], `work-plan-${fy.replace('/', '-')}.csv`);
  const print = () => printDocument('Annual Work Plan', reportBody());

  return <section data-workplan-report className="mt-6 space-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm md:p-6 print:border-0 print:shadow-none">
    <div className="flex flex-wrap items-end justify-between gap-3 print:hidden"><h2 className="text-center text-lg font-bold text-gray-900">WORK PLAN</h2><label className="text-sm font-medium">Financial Year<select value={financialYear} onChange={event => setFinancialYear(Number(event.target.value))} className="ml-2 rounded border px-3 py-2">{Array.from({ length: 6 }, (_, i) => currentFY() - 2 + i).map(year => <option key={year} value={year}>{year}/{year + 1}</option>)}</select></label></div>
    <p className="text-center text-sm">{record?.employee?.fullName || user?.name || ''} · {record?.employee?.payrollNumber || record?.employee?.employeeNumber || ''} · {record?.employee?.position || ''} · {record?.employee?.dept || user?.dept || ''}</p>
    <div className="flex flex-wrap gap-2 print:hidden"><button onClick={print} className="rounded-lg border px-3 py-2 text-sm">Print</button><button onClick={exportPdf} className="rounded-lg bg-[#801b70] px-3 py-2 text-sm font-semibold text-white">Export PDF</button><button onClick={exportWord} className="rounded-lg border px-3 py-2 text-sm">Export Word</button><button onClick={exportExcel} className="rounded-lg border px-3 py-2 text-sm">Export Excel</button></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {!loaded ? <p className="py-8 text-center text-sm text-gray-500">Loading work plan…</p> : <div className="overflow-x-auto"><table className="w-full min-w-[1050px] border-collapse text-sm"><thead className="bg-[#801b70] text-white"><tr>{['Departmental / Unit Objective', 'Individual Performance Target', 'Specific Tasks / Activities', 'Performance Indicators', 'Resources Required', 'Timelines (Start – End Date)'].map(title => <th key={title} className="border border-white/30 px-3 py-3 text-left">{title}</th>)}</tr></thead><tbody>{plans.map((plan: any) => <tr key={plan.id}><td className={cell}>{objectives.find(item => item.id === plan.linkedTargetId)?.title || plan.linkedTargetTitle || plan.objective || '—'}</td><td className={cell}>{plan.target || plan.annualTargets || '—'}</td><td className={cell}>{plan.specificActivities || '—'}</td><td className={cell}>{plan.performanceIndicators || '—'}</td><td className={cell}>{plan.requiredResources || '—'}</td><td className={cell}>{showDate(plan.startDate)} – {showDate(plan.dueDate)}</td></tr>)}{plans.length === 0 && <tr><td colSpan={6} className={`${cell} py-8 text-center text-gray-500`}>No individual targets saved for this financial year.</td></tr>}</tbody></table></div>}
    <div className="border-t pt-5"><SignatureLines financialYear={fy} audience="appraisee" appraiseeName={record?.employee?.fullName || user?.name || ''} supervisorName={record?.departmentHead?.name || ''} /></div>
  </section>;
}
