'use client';

import { useCallback, useEffect, useState } from 'react';
import PerformanceSubmissionControl from './PerformanceSubmissionControl';
import OrderedPerformanceItems from './OrderedPerformanceItems';

type Kind = 'workPlans' | 'quarterlyTargets' | 'kpis' | 'ipis';
type Field = { key: string; label: string; type?: string; required?: boolean; placeholder?: string; extra?: boolean; readOnly?: boolean };
const sections: { key: Kind; title: string; singular: string; endpoint: string; fields: Field[] }[] = [
  { key: 'workPlans', title: 'Work plans', singular: 'work plan', endpoint: 'workplans', fields: [
    { key: 'objective', label: 'Organizational Objective', required: true }, { key: 'keyResultArea', label: 'Key Result Area (KRA)', required: true }, { key: 'specificActivities', label: 'Specific Activities', required: true }, { key: 'expectedOutputs', label: 'Expected Outputs', required: true }, { key: 'expectedOutcomes', label: 'Expected Outcomes', required: true }, { key: 'performanceIndicators', label: 'Performance Indicators', required: true }, { key: 'annualTargets', label: 'Annual Targets', required: true }, { key: 'weight', label: 'Weight (%)', type: 'number', required: true }, { key: 'startDate', label: 'Start Date', type: 'date', required: true }, { key: 'dueDate', label: 'Due Date', type: 'date', required: true }, { key: 'status', label: 'Work plan status', type: 'select', required: true }, { key: 'supervisor', label: 'Supervisor (HOD)', readOnly: true }, { key: 'requiredResources', label: 'Required Resources', required: true },
  ] },
  { key: 'quarterlyTargets', title: 'Quarterly targets', singular: 'quarterly target', endpoint: 'quarterly', fields: [
    { key: 'year', label: 'Financial Year', required: true }, { key: 'quarter', label: 'Quarter (Q1–Q4)', required: true, placeholder: 'Q1, Q2, Q3 or Q4' }, { key: 'linkedWorkPlanId', label: 'Linked Workplan Activity', required: true }, { key: 'title', label: 'Quarterly Target', required: true }, { key: 'expectedOutcome', label: 'Expected Output', required: true }, { key: 'status', label: 'Status', required: true }, { key: 'actualAchievement', label: 'Actual Achievement', extra: true }, { key: 'achievementPercentage', label: 'Achievement Percentage', type: 'number', extra: true }, { key: 'challenges', label: 'Challenges', extra: true }, { key: 'correctiveActions', label: 'Corrective Actions', extra: true }, { key: 'supportingEvidence', label: 'Supporting Evidence', extra: true }, { key: 'supervisorComments', label: 'Supervisor Comments', extra: true }, { key: 'appraiseeComments', label: 'Appraisee Comments', extra: true },
  ] },
  { key: 'kpis', title: 'KPIs', singular: 'KPI', endpoint: 'kpis', fields: [
    { key: 'title', label: 'KPI Name', required: true }, { key: 'description', label: 'KPI Description', required: true }, { key: 'kpiCategory', label: 'KPI Category', extra: true }, { key: 'strategicObjective', label: 'Strategic Objective', extra: true }, { key: 'measurementMethod', label: 'Measurement Formula', required: true }, { key: 'measurementUnit', label: 'Measurement Unit', extra: true }, { key: 'baseline', label: 'Baseline', extra: true }, { key: 'targetValue', label: 'Target Value', required: true }, { key: 'currentValue', label: 'Actual Value', extra: true }, { key: 'achievementPercentage', label: 'Achievement Percentage', type: 'number', extra: true }, { key: 'weight', label: 'Weight (%)', type: 'number', extra: true }, { key: 'performanceStatus', label: 'Performance Status', extra: true },
  ] },
  { key: 'ipis', title: 'Individual performance indicators (IPIs)', singular: 'IPI', endpoint: 'ipis', fields: [
    { key: 'ipiCode', label: 'IPI Code', extra: true }, { key: 'indicatorName', label: 'Indicator Name', required: true }, { key: 'indicatorDescription', label: 'Indicator Description', extra: true }, { key: 'taskTitle', label: 'Linked Workplan Activity', required: true }, { key: 'unit', label: 'Measurement Unit', required: true }, { key: 'baseline', label: 'Baseline', required: true }, { key: 'annualTarget', label: 'Annual Target', extra: true }, { key: 'target', label: 'Quarterly Target', required: true }, { key: 'status', label: 'Status', extra: true }, { key: 'weight', label: 'Weight (%)', type: 'number', extra: true }, { key: 'dataSource', label: 'Data Source', extra: true }, { key: 'verificationMethod', label: 'Verification Method', extra: true },
  ] },
];
const empty = (kind: Kind) => Object.fromEntries(sections.find(s => s.key === kind)!.fields.map(f => [f.key, ''])) as Record<string, string>;

export default function HODMyPerformance({ initialTab = 'My Performance' }: { initialTab?: string }) {
  const [record, setRecord] = useState<any>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [formKind, setFormKind] = useState<Kind | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [editingKind, setEditingKind] = useState<Kind | null>(null);
  const [activeTab, setActiveTab] = useState(initialTab);
  useEffect(() => { setActiveTab(initialTab); }, [initialTab]);

  const load = useCallback(async () => {
    setError('');
    try { const response = await fetch('/api/performance/employee-detail'); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Could not load your performance record.'); setRecord(data); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not load your performance record.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const openCreate = (kind: Kind) => {
    const values = empty(kind);
    if (kind === 'workPlans') { values.supervisor = record?.employee?.directSupervisor || 'Assigned by employee profile'; values.status = 'Not Started'; }
    if (kind === 'quarterlyTargets') { values.quarter = `Q${Math.floor(new Date().getMonth() / 3) + 1}`; values.year = String(new Date().getFullYear()); values.status = 'Not Started'; }
    if (kind === 'kpis') { values.frequency = 'Quarterly'; values.performanceStatus = 'Not Started'; }
    if (kind === 'ipis') { values.baseline = '0'; values.current = '0'; values.unit = '%'; values.status = 'Not Started'; }
    setFormKind(kind); setForm(values); setEditing(null); setEditingKind(null); setNotice('');
  };
  const openEdit = (kind: Kind, item: any) => {
    const values = empty(kind);
    let details: Record<string, string> = {};
    try { details = typeof item.detailsJson === 'string' ? JSON.parse(item.detailsJson || '{}') : item.detailsJson || {}; } catch { details = {}; }
    for (const key of Object.keys(values)) { const value = item[key] ?? details[key]; values[key] = value == null ? '' : key.toLowerCase().includes('date') || key === 'dueDate' ? String(value).slice(0, 10) : String(value); }
    if (kind === 'workPlans') values.objective = item.objective || item.title || '';
    setFormKind(kind); setForm(values); setEditing(item.id); setEditingKind(kind); setNotice('');
  };
  const save = async () => {
    if (!formKind || !record?.employee?.id) return;
    const section = sections.find(s => s.key === formKind)!;
    const missing = section.fields.find(f => f.required && !form[f.key]?.trim());
    if (missing) { setNotice(`${missing.label} is required.`); return; }
    const payload: any = { ...form, employeeId: record.employee.id };
    const extraFields = section.fields.filter(field => field.extra).map(field => field.key);
    payload.detailsJson = Object.fromEntries(extraFields.map(key => [key, form[key] || '']));
    for (const key of extraFields) delete payload[key];
    if (formKind === 'workPlans') payload.target = form.annualTargets;
    if (formKind === 'quarterlyTargets') { payload.year = Number(form.year || new Date().getFullYear()); payload.weight = 0; }
    if (formKind === 'ipis') { payload.workPlanId = form.linkedWorkPlanId || form.workPlanId || record.workPlans?.[0]?.id; if (!payload.workPlanId) { setNotice('Create a work plan first, then add an IPI.'); return; } }
    if (formKind === 'kpis') payload.frequency = form.frequency || 'Quarterly';
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`/api/performance/${section.endpoint}${editing ? `/${editing}` : ''}`, { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || `Could not save ${section.singular}.`);
      setNotice(`${section.singular[0].toUpperCase()}${section.singular.slice(1)} ${editing ? 'updated' : 'saved'}.`); setFormKind(null); setEditing(null); setEditingKind(null); await load();
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not save performance details.'); }
    finally { setBusy(false); }
  };

  if (error) return <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">{error}</div>;
  if (!record) return <div className="rounded-xl bg-white p-10 text-center text-gray-500">Loading your performance record…</div>;
  const visibleSections = activeTab === 'HOD Workplan' ? sections.filter(section => section.key === 'workPlans')
    : activeTab === 'My Performance Targets' ? sections.filter(section => ['quarterlyTargets', 'kpis', 'ipis'].includes(section.key))
    : activeTab === 'My Performance Reports' ? sections.filter(section => ['quarterlyTargets', 'kpis', 'ipis'].includes(section.key))
    : activeTab === 'My Performance' ? sections : [];
  return <div className="space-y-5">
    <div><h2 className="text-lg font-semibold text-gray-900">My Performance</h2><p className="mt-1 text-sm text-gray-500">Manage your work plans, quarterly targets, KPIs and IPIs.</p></div>
    <div className="flex flex-wrap gap-2">{['My Performance', 'HOD Workplan', 'My Performance Targets', 'My Performance Reports', 'My Appraisal History'].map(tab => <button key={tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-3 py-2 text-sm font-medium ${activeTab === tab ? 'bg-purple-50 text-purple-800' : 'bg-white text-gray-600'}`}>{tab}</button>)}</div>
    {notice && <p role="status" className="rounded-lg bg-purple-50 px-4 py-3 text-sm text-purple-800">{notice}</p>}
    {activeTab === 'My Appraisal History' ? <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"><h3 className="font-semibold text-gray-900">My Appraisal History</h3>{record.appraisals?.length ? <div className="mt-3 divide-y">{record.appraisals.map((appraisal: any) => <article key={appraisal.id} className="py-3"><p className="font-medium">{appraisal.period} · {appraisal.overallRating ?? 'Pending'} / 5</p><p className="text-sm text-gray-600">{appraisal.hodComments || appraisal.status}</p><p className="text-xs text-gray-500">HR: {appraisal.hrRecommendation || 'Awaiting HR review'} · {appraisal.status}</p></article>)}</div> : <p className="mt-3 text-sm text-gray-500">No appraisal records available.</p>}</section> : visibleSections.map(section => {
      const items: any[] = record[section.key] || [];
      return <section key={section.key} className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold text-gray-900">{section.title}</h3><p className="mt-1 text-sm text-gray-500">{items.length ? `${items.length} saved` : `No ${section.title.toLowerCase()} added yet.`}</p></div><button onClick={() => openCreate(section.key)} className="rounded-lg px-3.5 py-2 text-sm font-semibold text-white" style={{ background: '#B22698' }}>+ Add {section.singular}</button></div>
        {formKind === section.key && <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/50 p-4"><h4 className="font-semibold text-gray-800">{editing && editingKind === section.key ? 'Edit' : 'New'} {section.singular}</h4><div className="mt-3 grid gap-3 sm:grid-cols-2">{section.fields.map(field => <label key={field.key} className="text-xs font-medium text-gray-600">{field.label}{field.required ? ' *' : ''}{field.key === 'linkedWorkPlanId' ? <select value={form[field.key] || ''} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"><option value="">Select activity</option>{(record.workPlans || []).map((plan: any) => <option key={plan.id} value={plan.id}>{plan.specificActivities || plan.objective}</option>)}</select> : field.key === 'status' || field.key === 'performanceStatus' ? <select value={form[field.key] || 'Not Started'} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select> : <input type={field.type || 'text'} readOnly={field.readOnly} value={form[field.key] || ''} placeholder={field.placeholder} onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm read-only:bg-gray-100" />}</label>)}</div><div className="mt-4 flex justify-end gap-2"><button onClick={() => { setFormKind(null); setEditing(null); setEditingKind(null); }} className="rounded-lg border bg-white px-3.5 py-2 text-sm">Cancel</button><button disabled={busy} onClick={() => void save()} className="rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" style={{ background: '#B22698' }}>{busy ? 'Saving…' : 'Save'}</button></div></div>}
        {items.length > 0 && <div className="mt-4"><OrderedPerformanceItems items={items} getId={item => item.id} getTitle={item => item.title || item.objective || item.indicatorName || item.indicator || section.singular} getSummary={item => item.target || item.kpiMeasurement || item.description || item.expectedOutcome || item.measurementCriteria || ''} getStatus={item => { try { const details = typeof item.detailsJson === 'string' ? JSON.parse(item.detailsJson || '{}') : item.detailsJson || {}; return item.status || details.status || details.Status || details['Performance Status'] || details.performanceStatus || ''; } catch { return item.status || ''; } }} getDate={item => item.startDate || item.dueDate || (item.year ? `${item.year}-01-01` : undefined)} renderItem={item => { let details: Record<string, any> = {}; try { details = typeof item.detailsJson === 'string' ? JSON.parse(item.detailsJson || '{}') : item.detailsJson || {}; } catch { details = {}; } return <div className="rounded-lg border border-gray-200 bg-gray-50 p-4"><h4 className="font-semibold text-gray-900">{item.title || item.objective || item.indicatorName || item.indicator || section.singular}</h4><dl className="mt-3 grid gap-2 sm:grid-cols-2">{Object.entries({ ...item, ...details }).filter(([key, value]) => !['id', 'employeeId', 'createdAt', 'updatedAt', 'detailsJson'].includes(key) && value != null && typeof value !== 'object').map(([key, value]) => <div key={key}><dt className="text-xs capitalize text-gray-500">{key.replace(/([A-Z])/g, ' $1')}</dt><dd className="text-sm text-gray-800">{String(value)}</dd></div>)}</dl><button onClick={() => openEdit(section.key, item)} className="mt-4 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700">Edit</button></div> }} /></div>}
      </section>;
    })}
    {activeTab === 'My Performance' && <PerformanceSubmissionControl />}
  </div>;
}
