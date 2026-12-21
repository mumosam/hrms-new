'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/authContext';
import { downloadExcel, downloadPdf, downloadWord, printDocument } from '../lib/uwezoDocument';

const currentFY = () => new Date().getMonth() >= 6 ? new Date().getFullYear() : new Date().getFullYear() - 1;
const parse = (value?: string | null) => { try { return value ? JSON.parse(value) : {}; } catch { return {}; } };
type Archive = { id: string; employeeId: string; period: string; formType: string; snapshotJson: string; archivedAt: string; closedBy?: string; employee?: any };

export default function ArchivedPasFormPanel() {
  const { user } = useAuth();
  const isHR = ['hr', 'admin'].includes(String(user?.role || '').toLowerCase());
  const [archives, setArchives] = useState<Archive[]>([]);
  const [selected, setSelected] = useState<Archive | null>(null);
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState(`${currentFY()-1}/${currentFY()}`);
  const [mpmc, setMpmc] = useState({ moderatedScore: '', remarks: '', minuteReference: '', minuteDate: '', chairperson: '', secretary: '' });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (query = '') => {
    setLoading(true); setError('');
    try {
      const response = await fetch(`/api/performance/archives${query ? `?search=${encodeURIComponent(query)}` : ''}`);
      const data = await response.json().catch(() => []);
      if (!response.ok) throw new Error(data?.error || 'Could not load archived PAS forms.');
      setArchives(Array.isArray(data) ? data : []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load archived PAS forms.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const snapshot = useMemo(() => selected ? parse(selected.snapshotJson) : null, [selected]);
  const officer = snapshot?.employee || selected?.employee || {};
  const appraisals = snapshot?.appraisals || [];
  const internAppraisals = snapshot?.internAppraisals || [];
  const targets = snapshot?.workPlans || [];
  const rows = appraisals.length ? appraisals : internAppraisals;

  const closeCycle = async () => {
    setNotice(''); setError('');
    try {
      const response = await fetch('/api/performance/archives', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ period, confirmClosed: true, ...mpmc }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not close this appraisal cycle.');
      setNotice(data.message || `${period} archived.`); await load(search);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not close appraisal cycle.'); }
  };

  const contentRows = () => {
    const line = [`Historical PAS Form · ${selected?.formType}`, `Financial year: ${selected?.period}`, `Name: ${officer.fullName || '—'}`, `P/No: ${officer.payrollNumber || officer.employeeNumber || '—'}`, `Designation: ${officer.position || '—'}`, `Department: ${officer.dept || '—'}`, `Job group: ${officer.grade || '—'}`, `Station: ${officer.dutyStation || officer.region || '—'}`, `Archived: ${selected?.archivedAt ? new Date(selected.archivedAt).toLocaleDateString('en-GB') : '—'}`];
    targets.forEach((target: any) => line.push(`Target: ${target.target || target.objective || target.title || '—'} | Indicators: ${target.performanceIndicators || '—'}`));
    appraisals.forEach((item: any) => line.push(`Appraisal: ${item.period} · ${item.status} · score ${item.overallScore ?? '—'} · rating ${item.overallRating ?? '—'} · HOD: ${item.hodComments || '—'} · HR recommendation: ${item.hrRecommendation || '—'}`));
    internAppraisals.forEach((item: any) => line.push(`Intern appraisal: ${item.submittedBy} · ${item.status} · ${item.formData}`));
    return line;
  };
  const archiveBody = () => `<h2>ARCHIVED PAS FORM · ${selected?.formType || ''}</h2><p>${officer.fullName || '—'} · ${selected?.period || ''}</p><table>${contentRows().map(text => `<tr><td>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</td></tr>`).join('')}</table>`;
  const print = () => printDocument('Archived PAS Form', archiveBody());
  const exportWord = () => downloadWord('Archived PAS Form', archiveBody(), `archived-pas-${selected?.period.replace('/', '-')}.doc`);
  const exportExcel = () => downloadExcel('Archived PAS Form', contentRows().map(text => [text]), `archived-pas-${selected?.period.replace('/', '-')}.csv`);
  const exportPdf = () => void downloadPdf('Archived PAS Form', archiveBody(), `archived-pas-${selected?.period.replace('/', '-')}.pdf`);

  return <section className="mt-6 space-y-4 rounded-xl border bg-white p-4 shadow-sm md:p-6">
    <div><h2 className="text-xl font-bold">PAS Form - Archived</h2><p className="mt-1 text-sm text-gray-500">Read-only, frozen snapshots from closed appraisal cycles.</p></div>
    {isHR && <div className="space-y-3 rounded-lg bg-gray-50 p-4"><div className="flex flex-wrap gap-2"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or P/No" className="min-w-64 flex-1 rounded border px-3 py-2 text-sm"/><button onClick={()=>void load(search)} className="rounded border px-4 py-2 text-sm">Search archives</button></div><div className="border-t pt-3"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><label className="text-sm font-medium">Financial Year<select value={period} onChange={e=>setPeriod(e.target.value)} className="mt-1 block w-full rounded border bg-white px-3 py-2">{Array.from({length:12},(_,index)=>currentFY()-index).map(year=><option key={year} value={`${year}/${year+1}`}>{year}/{year+1}</option>)}</select></label><label className="text-sm font-medium">MPMC moderated score (if varied)<input value={mpmc.moderatedScore} onChange={e=>setMpmc(v=>({...v,moderatedScore:e.target.value}))} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label><label className="text-sm font-medium">Minute reference number *<input value={mpmc.minuteReference} onChange={e=>setMpmc(v=>({...v,minuteReference:e.target.value}))} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label><label className="text-sm font-medium">Minute date *<input type="date" value={mpmc.minuteDate} onChange={e=>setMpmc(v=>({...v,minuteDate:e.target.value}))} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label><label className="text-sm font-medium">Committee Chairperson<input value={mpmc.chairperson} onChange={e=>setMpmc(v=>({...v,chairperson:e.target.value}))} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label><label className="text-sm font-medium">Secretary (Head of HRM)<input value={mpmc.secretary} onChange={e=>setMpmc(v=>({...v,secretary:e.target.value}))} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label><label className="text-sm font-medium sm:col-span-2 lg:col-span-3">Committee remarks &amp; final decision *<textarea value={mpmc.remarks} onChange={e=>setMpmc(v=>({...v,remarks:e.target.value}))} rows={2} className="mt-1 block w-full rounded border bg-white px-3 py-2" /></label></div><p className="mt-2 text-xs text-gray-500">Only HR-approved appraisal records are snapshotted. Confirm that MPMC moderation is complete before closing the cycle.</p><button onClick={()=>void closeCycle()} className="mt-3 rounded-lg bg-[#801b70] px-4 py-2.5 text-sm font-semibold text-white">Confirm cycle closed &amp; archive approved forms</button></div></div>}
    {notice&&<p role="status" className="rounded bg-green-50 p-3 text-sm text-green-800">{notice}</p>}{error&&<p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading?<p className="py-6 text-center text-sm text-gray-500">Loading archive…</p>:archives.length===0?<p className="rounded border border-dashed p-8 text-center text-sm text-gray-500">No closed appraisal records are available.</p>:<div className="overflow-x-auto rounded border"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-[#801b70] text-white"><tr>{['Financial Year','Officer','P/No','Form','Archived',''].map(label=><th key={label} className="px-3 py-2">{label}</th>)}</tr></thead><tbody>{archives.map(item=><tr key={item.id} className="border-t"><td className="px-3 py-3">{item.period}</td><td className="px-3 py-3">{item.employee?.fullName || parse(item.snapshotJson).employee?.fullName || '—'}</td><td className="px-3 py-3">{item.employee?.payrollNumber || item.employee?.employeeNumber || parse(item.snapshotJson).employee?.payrollNumber || '—'}</td><td className="px-3 py-3">{item.formType}</td><td className="px-3 py-3">{new Date(item.archivedAt).toLocaleDateString('en-GB')}</td><td className="px-3 py-3"><button onClick={()=>setSelected(item)} className="rounded border px-3 py-1.5 text-xs font-semibold text-purple-800">View</button></td></tr>)}</tbody></table></div>}
    {selected&&<div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4"><section className="mx-auto my-8 max-w-5xl space-y-4 rounded-xl bg-white p-5 shadow-xl"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-lg font-bold">Archived PAS Form · {selected.formType}</h3><p className="text-sm text-gray-600">{officer.fullName || '—'} · {selected.period} · Archived {new Date(selected.archivedAt).toLocaleDateString('en-GB')}</p></div><button onClick={()=>setSelected(null)} className="rounded border px-3 py-1.5 text-sm">Close</button></div><div className="flex flex-wrap gap-2">{[['Print',print],['Export PDF',exportPdf],['Export Word',exportWord],['Export Excel',exportExcel]].map(([label,fn]:any)=><button key={label} onClick={fn} className="rounded border px-3 py-2 text-sm">{label}</button>)}</div><div className="grid gap-2 rounded border p-3 text-sm md:grid-cols-2">{[['Name',officer.fullName],['P/No',officer.payrollNumber||officer.employeeNumber],['Designation',officer.position],['Department',officer.dept],['Job Group',officer.grade],['Station',officer.dutyStation||officer.region]].map(([label,value])=><p key={label}><b>{label}:</b> {value||'—'}</p>)}</div><h4 className="font-semibold">Performance targets and workplan snapshot</h4><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="bg-gray-100"><tr>{['Target','Indicators','Status','Progress'].map(label=><th key={label} className="border px-3 py-2 text-left">{label}</th>)}</tr></thead><tbody>{targets.map((target:any)=><tr key={target.id}><td className="border px-3 py-2">{target.target||target.objective||target.title}</td><td className="border px-3 py-2">{target.performanceIndicators||'—'}</td><td className="border px-3 py-2">{target.status||'—'}</td><td className="border px-3 py-2">{target.progress ?? '—'}</td></tr>)}</tbody></table></div><h4 className="font-semibold">Final appraisal records</h4><div className="space-y-3">{rows.map((item:any,index:number)=><article key={item.id||index} className="rounded border p-3 text-sm"><p><b>Period:</b> {item.period||selected.period} · <b>Status:</b> {item.status||'HR approved'}</p><p><b>Score:</b> {item.overallScore ?? item.overallRating ?? '—'} · <b>Supervisor:</b> {item.supervisor||'—'}</p><p className="mt-1 whitespace-pre-wrap"><b>HOD comments:</b> {item.hodComments||'—'}</p><p className="whitespace-pre-wrap"><b>HR recommendation:</b> {item.hrRecommendation||'—'}</p>{item.formData&&<pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded bg-gray-50 p-3 text-xs">{JSON.stringify(parse(item.formData),null,2)}</pre>}</article>)}</div><section className="rounded border p-4"><h4 className="font-semibold">MPMC moderation · closed cycle</h4><p className="mt-2 text-sm"><b>Moderated score:</b> {mpmc.moderatedScore||'—'}</p><p className="text-sm"><b>Committee decision:</b> {mpmc.remarks||'—'}</p><p className="text-sm"><b>Minutes:</b> {mpmc.minuteReference||'—'} · {mpmc.minuteDate||'—'}</p><p className="mt-3 text-sm">Chairperson: {mpmc.chairperson||'—'} · Secretary (Head of HRM): {mpmc.secretary||'—'}</p></section></section></div>}
  </section>;
}
