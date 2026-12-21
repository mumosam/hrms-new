'use client';

import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import SignaturePad from './SignaturePad';

const readForm = (record: any) => { try { return JSON.parse(record.formData || '{}'); } catch { return {}; } };
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

export default function InternAppraisalRecords({ audience }: { audience: 'intern' | 'hr' }) {
  const [records, setRecords] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [signature, setSignature] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const response = await fetch('/api/performance/intern-appraisals');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load intern evaluation records.');
    setRecords(Array.isArray(data) ? (audience === 'intern' ? data.filter((record: any) => ['InternAppraisalSubmitted', 'ApprovedByHR'].includes(record.performanceSubmission?.status)) : data) : []);
  };
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : 'Could not load intern evaluation records.')); }, []);

  const download = async (record: any) => {
    const form = readForm(record);
    const employee = record.employee || {};
    const doc = new jsPDF();
    const letterhead = await fetch('/branding/uwezo-letterhead.jpg').then(r => r.blob()).then(blob => new Promise<string>((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(blob);
    })).catch(() => '');
    const lines: string[] = [
      `Intern: ${form.internName || employee.fullName || '—'}`, `P/No: ${form.internNumber || employee.employeeNumber || '—'}`,
      `ID No: ${form.nationalId || '—'}`, `Internship dates: ${form.internshipStart || '—'} to ${form.internshipEnd || '—'}`,
      `Supervisor: ${form.supervisorName || '—'} · ${form.supervisorEmail || '—'} · ${form.supervisorPhone || '—'}`,
      `Department: ${employee.dept || '—'}`, `Position: ${employee.position || 'Intern'}`, `Evaluation period: ${form.evaluationPeriod || '—'}`, '', 'WORK PERFORMANCE',
    ];
    (form.workTasks || []).forEach((x: any, i: number) => lines.push(`${i + 1}. ${x.task || '—'} | Outcome: ${x.outcome || '—'} | Rating: ${x.rating || '—'}`));
    lines.push('', 'ATTENDANCE', `Present throughout: ${form.attendancePresent || '—'}`, `Days absent: ${form.daysAbsent || '—'}`, `Reasons: ${form.absenceReasons || '—'}`, `Action/recommendations: ${form.actionRecommendations || '—'}`, '', 'PERSONAL AND BEHAVIOURAL ATTRIBUTES');
    const attributes = ['Job Performance', 'Knowledge of Work', 'Work Habits and Ability to Learn', 'Critical Thinking and Problem Solving', 'Interpersonal Relations and Team Work', 'Communication', 'Professionalism and Integrity', 'General Conduct'];
    attributes.forEach((name, i) => lines.push(`${i + 1}. ${name}: ${form.ratings?.[i] ?? '—'}/5`));
    lines.push('', 'OVERALL EVALUATION', `Met expectations: ${form.overallMet || '—'}`, `Outstanding qualities: ${(form.outstandingQualities || []).join(', ') || '—'}`, `Areas to improve: ${(form.improvementQualities || []).join(', ') || '—'}`, `Coursework/experience recommendations: ${form.courseworkRecommendations || '—'}`, `Discussed with intern: ${form.discussedWithIntern || '—'}`, '', `Supervisor: ${form.supervisorName || '—'} · ${form.supervisorDate || '—'}`, `Head of Human Resource: ${form.hrName || 'Pending HR sign-off'} · ${form.hrDate || '—'}`);
    let y = 12;
    if (letterhead) { doc.addImage(letterhead, 'JPEG', 71.5, 8, 66.9, 26.7); y = 42; }
    for (const line of lines) {
      const wrapped = doc.splitTextToSize(line, 175);
      if (y + wrapped.length * 5.5 > 280) { doc.addPage(); y = 16; }
      doc.text(wrapped, 18, y); y += wrapped.length * 5.5;
    }
    for (const [label, data] of [['HOD signature', form.supervisorSignature], ['HR signature', form.hrSignature]] as const) {
      if (data?.startsWith('data:image/')) {
        if (y > 255) { doc.addPage(); y = 18; }
        doc.text(label, 18, y + 5); doc.addImage(data, 'PNG', 62, y - 3, 42, 12); y += 16;
      }
    }
    doc.save(`PSC-PSIP-E1-${(employee.employeeNumber || 'intern').replace(/[^a-z0-9-]/gi, '-')}.pdf`);
  };

  const signAsHr = async () => {
    if (!selected || !signature) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const response = await fetch(`/api/performance/intern-appraisals/${selected.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save HR sign-off.');
      await load(); setSelected({ ...selected, ...result }); setSignature(''); setNotice('HR sign-off saved. The updated evaluation is available to the intern.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save HR sign-off.'); }
    finally { setBusy(false); }
  };

  return <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
    <div><h2 className="text-lg font-semibold text-gray-900">{audience === 'intern' ? 'Quarterly evaluations' : 'Intern evaluations submitted'}</h2><p className="mt-1 text-sm text-gray-500">PSC/PSIP.E1 evaluation copies submitted by the HOD.</p></div>
    {audience === 'intern' && records.length > 0 && <p role="status" className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">Your HOD’s internship evaluation and recommendations are available below to view or download. HR approval status is shown on each record.</p>}
    {notice && <p role="status" className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}{error && <p className="mt-4 text-sm text-red-700">{error}</p>}
    {!records.length && !error ? <p className="mt-5 text-sm text-gray-500">No quarterly evaluations yet.</p> : <div className="mt-4 divide-y">{records.map(record => { const form = readForm(record); return <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-medium text-gray-900">{record.employee?.fullName || 'Intern'} · {form.evaluationPeriod || 'Quarterly evaluation'}</p><p className="text-xs text-gray-500">Submitted {new Date(record.submittedAt).toLocaleDateString('en-GB')} · {record.employee?.employeeNumber || ''} · {record.performanceSubmission?.status === 'ApprovedByHR' ? 'Approved by HR' : 'HOD appraisal submitted · Awaiting HR approval'}</p></div><div className="flex gap-2"><button onClick={() => { setSelected(record); setSignature(''); setError(''); }} className="rounded-lg border px-3 py-2 text-sm font-medium">View</button><button onClick={() => void download(record)} className="rounded-lg bg-purple-700 px-3 py-2 text-sm font-semibold text-white">Download PDF</button></div></div>; })}</div>}
    {selected && (() => { const form = readForm(selected); return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4"><div className="mx-auto my-8 max-w-4xl rounded-2xl bg-white p-6 shadow-xl"><div className="flex justify-end"><button onClick={() => setSelected(null)} className="rounded border px-3 py-1">Close</button></div><img src="/uwezo-letterhead.png" alt="Uwezo Fund Oversight Board" className="mx-auto mb-5 w-full max-w-3xl"/><h3 className="text-xl font-bold">Intern Performance Evaluation · PSC/PSIP.E1</h3><p className="text-sm text-gray-500">{selected.employee?.fullName} · {form.evaluationPeriod}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{Object.entries(form).filter(([key]) => !['supervisorSignature', 'hrSignature'].includes(key)).map(([key, value]) => <div key={key} className="rounded-lg bg-gray-50 p-3"><p className="text-xs font-semibold uppercase text-gray-500">{key.replace(/[A-Z]/g, m => ` ${m}`).trim()}</p><pre className="mt-1 whitespace-pre-wrap break-words font-sans text-sm text-gray-800">{typeof value === 'string' ? value : JSON.stringify(value, null, 2)}</pre></div>)}</div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-lg border p-4"><p className="font-semibold">Supervisor signature</p>{form.supervisorSignature?.startsWith('data:image/') ? <img src={form.supervisorSignature} alt="HOD signature" className="mt-2 h-16 max-w-full"/> : <p className="mt-2 text-sm text-gray-500">Not signed</p>}</div><div className="rounded-lg border p-4"><p className="font-semibold">Head of Human Resource</p>{form.hrSignature?.startsWith('data:image/') ? <img src={form.hrSignature} alt="HR signature" className="mt-2 h-16 max-w-full"/> : <p className="mt-2 text-sm text-gray-500">Awaiting HR sign-off</p>}<p className="mt-1 text-xs text-gray-500">{form.hrName || ''} · {form.hrDate || ''}</p></div></div>
      {audience === 'hr' && !form.hrSignature && <div className="mt-5 rounded-xl border border-purple-200 bg-purple-50 p-4"><p className="mb-3 font-semibold">HR completion</p><label className="mb-3 block text-sm">Date (automatically set when saved)<input readOnly value={today()} className="mt-1 block w-full rounded border bg-white p-2"/></label><SignaturePad label="Head of Human Resource signature" value={signature} onChange={setSignature}/><button disabled={busy || !signature} onClick={() => void signAsHr()} className="mt-4 rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Approve and sign evaluation'}</button></div>}
      {audience === 'hr' && form.hrSignature && <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm font-medium text-green-800">HR has completed final approval and signed this evaluation.</p>}
      <button onClick={() => void download(selected)} className="mt-5 rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white">Download PDF</button></div></div>; })()}
  </section>;
}
