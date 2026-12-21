'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import HOSLayout from '../../../components/HOSLayout';
import QuarterlyReportPanel from '../../../components/QuarterlyReportPanel';
import SpasFormPanel from '../../../components/SpasFormPanel';
import ArchivedPasFormPanel from '../../../components/ArchivedPasFormPanel';
import DepartmentObjectivesPanel from '../../../components/DepartmentObjectivesPanel';
import SupervisorEvaluationPanel from '../../../components/SupervisorEvaluationPanel';
import PasGuidelinesFrame from '../../../components/PasGuidelinesFrame';

const ITEMS: Record<string, string> = {
  objectives: 'Department Objectives', supervisor: 'Supervisor Evaluation', workplan: 'Work Plan',
  'quarterly-report': 'Quarterly Report', spas: 'SPAS Form', archive: 'PAS Form - Archived', guidelines: 'PAS Guidelines',
};

export default function HOSPerformancePage() {
  const searchParams = useSearchParams();
  const section = searchParams.get('section') || 'objectives';
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setError('');
      if (['guidelines', 'quarterly-report', 'spas', 'archive', 'objectives', 'supervisor'].includes(section)) return;
      const endpoint = section === 'objectives' ? '/api/performance/department-targets?all=1'
        : section === 'supervisor' ? '/api/performance/submissions?kind=hod'
        : section === 'quarterly-report' ? '/api/performance/quarterly?all=1'
        : '/api/performance/workplans?all=1';
      try {
        const response = await fetch(endpoint);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data?.error || 'Could not load performance records.');
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (cause) { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load performance records.'); }
    };
    void load();
    return () => { cancelled = true; };
  }, [section]);

  return <HOSLayout title={ITEMS[section] || 'Executive Appraisal'}>
    <section className="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      {section === 'objectives' ? <DepartmentObjectivesPanel mode="manage" /> : section === 'supervisor' ? <SupervisorEvaluationPanel /> : <>
      <div><h2 className="text-lg font-semibold text-gray-900">{ITEMS[section] || 'Executive Appraisal'}</h2><p className="mt-1 text-sm text-gray-500">Executive performance oversight and records.</p></div>
      {section === 'quarterly-report' ? <QuarterlyReportPanel /> : section === 'spas' ? <SpasFormPanel /> : section === 'archive' ? <ArchivedPasFormPanel /> : section === 'guidelines' ? <PasGuidelinesFrame /> : error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : rows.length === 0 ? <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">No records are available.</p> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#801b70] text-white"><tr>{['Record', 'Department / Staff', 'Status', 'Details'].map(label => <th key={label} className="px-3 py-2">{label}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={row.id || i} className="border-b"><td className="px-3 py-3">{row.title || row.stage || row.reference || ITEMS[section]}</td><td className="px-3 py-3">{row.employee?.fullName || row.dept || row.employeeName || '—'}</td><td className="px-3 py-3">{row.status || '—'}</td><td className="px-3 py-3">{row.description || row.objective || row.reviewComment || '—'}</td></tr>)}</tbody></table></div>}
      </>}
    </section>
  </HOSLayout>;
}
