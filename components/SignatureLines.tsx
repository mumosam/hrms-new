'use client';

import { useEffect, useRef, useState } from 'react';
import SignaturePad from './SignaturePad';

type Signoff = { appraiseeSignature?: string | null; appraiseeSignedAt?: string | null; supervisorSignature?: string | null; supervisorSignedAt?: string | null; supervisorComment?: string | null };
const dateOnly = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-GB') : '__________________';

export default function SignatureLines({ financialYear, employeeId, audience, appraiseeName, supervisorName, onAppraiseeSignature, resign = 0 }: { financialYear: string; employeeId?: string; audience: 'appraisee' | 'supervisor' | 'view'; appraiseeName: string; supervisorName: string; onAppraiseeSignature?: (signature: string) => void; resign?: number }) {
  const [signoff, setSignoff] = useState<Signoff | null>(null);
  const [drawn, setDrawn] = useState('');
  const [comment, setComment] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const resignRef = useRef(0);

  const load = () => {
    const query = new URLSearchParams({ document: 'appraisee', financialYear, ...(employeeId ? { employeeId } : {}) });
    void fetch(`/api/performance/signoffs?${query}`).then(response => response.ok ? response.json() : null).then(data => {
      if (!data) return;
      if (resignRef.current > 0) { setSignoff({ ...data, appraiseeSignature: null, appraiseeSignedAt: null }); return; }
      setSignoff(data);
      if (data.appraiseeSignature) onAppraiseeSignature?.(data.appraiseeSignature);
    }).catch(() => {});
  };
  useEffect(() => { load(); }, [financialYear, employeeId]);
  useEffect(() => {
    resignRef.current = resign;
    if (resign < 1) return;
    setDrawn('');
    setSignoff(current => current ? { ...current, appraiseeSignature: null, appraiseeSignedAt: null } : current);
    onAppraiseeSignature?.('');
  }, [resign]);

  const saveSupervisor = async () => {
    if (!drawn.startsWith('data:image')) { setNotice('Draw your signature on the supervisor line.'); return; }
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/performance/signoffs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ document: 'appraisee', financialYear, employeeId, signature: drawn, comment }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not save the supervisor signature.');
      setSignoff(data); setDrawn(''); setNotice('Supervisor signature saved.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save the supervisor signature.'); }
    finally { setBusy(false); }
  };

  const appraiseeInk = signoff?.appraiseeSignature?.startsWith('data:image') ? signoff.appraiseeSignature : '';
  const supervisorInk = signoff?.supervisorSignature?.startsWith('data:image') ? signoff.supervisorSignature : '';
  return <div className="space-y-8 text-sm">
    <div>
      <p className="font-semibold">Appraisee: {appraiseeName}</p>
      <div className="mt-4">Signature: {appraiseeInk ? <img src={appraiseeInk} alt="Appraisee signature" className="mt-1 inline-block h-14 align-middle" /> : audience === 'appraisee' ? <div className="mt-2"><SignaturePad label="" value={drawn} onChange={value => { setDrawn(value); onAppraiseeSignature?.(value); }} /></div> : <span> ______________________________</span>}</div>
      <p className="mt-2">Date: {signoff?.appraiseeSignedAt ? dateOnly(signoff.appraiseeSignedAt) : drawn && audience === 'appraisee' ? new Date().toLocaleDateString('en-GB') : '__________________'}</p>
    </div>
    <div>
      <p className="font-semibold">Supervisor: {supervisorName}</p>
      {signoff?.supervisorComment ? <p className="mt-2 whitespace-pre-wrap">{signoff.supervisorComment}</p> : null}
      <div className="mt-4">Signature: {supervisorInk ? <img src={supervisorInk} alt="Supervisor signature" className="mt-1 inline-block h-14 align-middle" /> : audience === 'supervisor' ? <div className="mt-2"><textarea rows={2} value={comment} onChange={event => setComment(event.target.value)} className="mb-2 w-full rounded border p-2" placeholder="Supervisor comment" /><SignaturePad label="" value={drawn} onChange={setDrawn} /><button type="button" disabled={busy || !drawn} onClick={() => void saveSupervisor()} className="mt-2 rounded bg-[#801b70] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save signature'}</button></div> : <span> ______________________________</span>}</div>
      <p className="mt-2">Date: {signoff?.supervisorSignedAt ? dateOnly(signoff.supervisorSignedAt) : drawn && audience === 'supervisor' ? new Date().toLocaleDateString('en-GB') : '__________________'}</p>
    </div>
    {notice && <p className="text-sm text-[#801b70]">{notice}</p>}
  </div>;
}
