'use client';

import { useEffect, useState } from 'react';
import SignaturePad from './SignaturePad';

type Signoff = { appraiseeSignature?: string | null; appraiseeSignedAt?: string | null; supervisorSignature?: string | null; supervisorSignedAt?: string | null; supervisorComment?: string | null };
const dateOnly = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '';
const ink = (value?: string | null) => value?.startsWith('data:image') ? <img src={value} alt="Signature" className="h-16" /> : value || '';

export default function PerformanceSignoff({ document, financialYear, employeeId, audience, label }: { document: 'workplan' | 'quarterly' | 'appraisee'; financialYear: string; employeeId?: string; audience: 'appraisee' | 'supervisor'; label?: string }) {
  const [signoff, setSignoff] = useState<Signoff | null>(null);
  const [signature, setSignature] = useState('');
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const today = new Date().toLocaleDateString('en-GB');

  useEffect(() => {
    const query = new URLSearchParams({ document, financialYear, ...(employeeId ? { employeeId } : {}) });
    void fetch(`/api/performance/signoffs?${query}`).then(response => response.ok ? response.json() : null).then(data => { if (data) setSignoff(data); }).catch(() => {});
  }, [document, financialYear, employeeId]);

  const sign = async () => {
    if (!signature.startsWith('data:image')) { setNotice('Draw your signature before saving.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/performance/signoffs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ document, financialYear, employeeId, comment, signature }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save the signature.');
      setSignoff(data);
      setSignature('');
      setComment('');
      setNotice('Signature saved.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the signature.'); }
    finally { setBusy(false); }
  };

  const mine = audience === 'appraisee' ? !signoff?.appraiseeSignedAt : Boolean(signoff?.appraiseeSignedAt) && !signoff?.supervisorSignedAt;
  const cell = 'border border-gray-300 px-3 py-2 align-top text-sm';
  return <div className="mt-4">
    {label && <h3 className="bg-[#801b70] px-3 py-2 text-center text-sm font-bold text-white">{label}</h3>}
    <table className="w-full border-collapse">
      <tbody>
        <tr><th className={`${cell} w-48 bg-gray-100 text-left`}>Appraisee signature</th><td className={cell}>{ink(signoff?.appraiseeSignature)}</td></tr>
        <tr><th className={`${cell} bg-gray-100 text-left`}>Date signed</th><td className={cell}>{dateOnly(signoff?.appraiseeSignedAt)}</td></tr>
        <tr><th className={`${cell} bg-gray-100 text-left`}>Supervisor signature</th><td className={cell}>{ink(signoff?.supervisorSignature)}{signoff?.supervisorComment ? <p className="mt-1 whitespace-pre-wrap">{signoff.supervisorComment}</p> : null}</td></tr>
        <tr><th className={`${cell} bg-gray-100 text-left`}>Date signed</th><td className={cell}>{dateOnly(signoff?.supervisorSignedAt)}</td></tr>
        {mine && <tr><th className={`${cell} bg-gray-100 text-left`}>Sign</th><td className={cell}><SignaturePad label={audience === 'appraisee' ? 'Draw appraisee signature' : 'Draw supervisor signature'} value={signature} onChange={setSignature} />{audience === 'supervisor' && <textarea rows={2} value={comment} onChange={event => setComment(event.target.value)} className="mt-2 w-full rounded border p-2" placeholder="Comment, where one is needed" />}<p className="mt-2 text-sm">Date: {signature ? today : ''}</p><button type="button" disabled={busy || !signature} onClick={() => void sign()} className="mt-2 rounded bg-[#801b70] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save signature'}</button></td></tr>}
      </tbody>
    </table>
    {notice && <p className="py-2 text-sm text-[#801b70]">{notice}</p>}
  </div>;
}
