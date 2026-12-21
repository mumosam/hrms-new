'use client';

import { useEffect, useRef, useState } from 'react';
import { useHRStamp } from '../../../lib/hrStampStore';
import { useAuth } from '../../../lib/authContext';
import SignaturePad from '../../../components/SignaturePad';

export default function HRStampSection() {
  const { signature, signatureName, setSignature } = useHRStamp();
  const { user } = useAuth();
  const [toast, setToast] = useState('');
  const [name, setName] = useState('');
  const [draftSignature, setDraftSignature] = useState('');
  const [method, setMethod] = useState<'upload' | 'draw'>('upload');
  const signatureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setName(signatureName || user?.name || ''), [signatureName, user?.name]);

  const saveFile = (file?: File) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setToast('File too large. Maximum 2MB.'); return; }
    const reader = new FileReader();
    reader.onload = event => {
      const image = event.target?.result as string;
      setDraftSignature(image);
      setMethod('upload');
      setToast('Signature image ready. Save it to apply.');
      window.setTimeout(() => setToast(''), 3500);
    };
    reader.readAsDataURL(file);
  };

  return <div className="max-w-2xl space-y-5">
    {toast && <div role="status" className="fixed right-5 top-5 z-[100] rounded-xl bg-green-600 px-5 py-3 text-sm font-medium text-white shadow-lg">{toast}</div>}
    <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
      The HR signer name and signature are saved for the leave computation form. HOD and Head of Secretariat signatures are captured during their approval steps.
    </div>
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="font-bold text-gray-900">HR signature</h2>
      <p className="mt-1 text-sm text-gray-500">This signature and signer name appear in the HR sign-off area on the leave computation form.</p>
      <label className="mt-4 block text-sm font-medium text-gray-700">HR signer name<input value={name} onChange={event => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5" placeholder="Name of HR signatory" /></label>
      <div className="mt-5 flex gap-2 border-b">{(['upload', 'draw'] as const).map(option => <button key={option} type="button" onClick={() => setMethod(option)} className={`border-b-2 px-3 py-2 text-sm font-semibold ${method === option ? 'border-[#b828a0] text-[#8a1d79]' : 'border-transparent text-gray-500'}`}>{option === 'upload' ? 'Upload signature' : 'Sign on screen'}</button>)}</div>
      {method === 'upload' ? <div className="py-4"><button onClick={() => signatureInputRef.current?.click()} className="rounded-lg bg-[#b828a0] px-4 py-2.5 text-sm font-semibold text-white">{draftSignature || signature ? 'Choose another image' : 'Choose signature image'}</button><p className="mt-2 text-xs text-gray-500">PNG or JPEG, up to 2 MB.</p></div> : <div className="py-4"><SignaturePad label="Draw HR signature" value={draftSignature} onChange={setDraftSignature} /></div>}
      {(draftSignature || signature) ? <div className="my-3 rounded-xl border border-dashed border-purple-200 bg-purple-50 p-4 text-center"><img src={draftSignature || signature || ''} alt="HR signature preview" className="mx-auto max-h-20 max-w-full object-contain" /></div> : <p className="my-3 rounded-xl border border-dashed p-6 text-center text-sm text-gray-500">No HR signature saved.</p>}
      <div className="flex flex-wrap gap-2"><button disabled={!(draftSignature || signature) || !name.trim()} onClick={() => { setSignature(draftSignature || signature, name.trim()); setDraftSignature(''); setToast('HR signature and signer name saved.'); window.setTimeout(() => setToast(''), 3500); }} className="rounded-lg bg-[#b828a0] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Save HR signature</button>{signature && <button onClick={() => { setSignature(null); setDraftSignature(''); setToast('HR signature removed.'); window.setTimeout(() => setToast(''), 3500); }} className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700">Remove signature</button>}</div>
      <input ref={signatureInputRef} type="file" accept="image/png,image/jpeg,image/jpg" className="hidden" onChange={event => { saveFile(event.target.files?.[0]); event.target.value = ''; }} />
    </section>
  </div>;
}
