'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const STAMP_KEY = 'hr_office_stamp_b64';
const SIGNATURE_KEY = 'hr_officer_signature_b64';
const SIGNATURE_NAME_KEY = 'hr_officer_signature_name';
const HOS_STAMP_KEY = 'hos_office_stamp_b64';

export function getHRStamp(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(STAMP_KEY);
}

export function getHRSignature(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(SIGNATURE_KEY);
}

export function getHOSStamp(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(HOS_STAMP_KEY);
}

interface HRStampStore {
  stamp: string | null;
  signature: string | null;
  signatureName: string | null;
  hosStamp: string | null;
  setStamp: (b64: string | null) => void;
  setSignature: (b64: string | null, name?: string | null) => void;
  setHOSStamp: (b64: string | null) => void;
}

const HRStampContext = createContext<HRStampStore | undefined>(undefined);

export function HRStampProvider({ children }: { children: ReactNode }) {
  const [stamp, setStampState] = useState<string | null>(null);
  const [signature, setSignatureState] = useState<string | null>(null);
  const [signatureName, setSignatureNameState] = useState<string | null>(null);
  const [hosStamp, setHOSStampState] = useState<string | null>(null);

  useEffect(() => {
    setStampState(localStorage.getItem(STAMP_KEY));
    setSignatureState(localStorage.getItem(SIGNATURE_KEY));
    setSignatureNameState(localStorage.getItem(SIGNATURE_NAME_KEY));
    setHOSStampState(localStorage.getItem(HOS_STAMP_KEY));
    fetch('/api/leave/office-stamp').then(r => r.ok ? r.json() : null).then(data => {
      if (data?.stamp) { localStorage.setItem(STAMP_KEY, data.stamp); setStampState(data.stamp); }
      if (data?.signature) { localStorage.setItem(SIGNATURE_KEY, data.signature); setSignatureState(data.signature); }
      if (data?.signatureName) { localStorage.setItem(SIGNATURE_NAME_KEY, data.signatureName); setSignatureNameState(data.signatureName); }
      if (data?.hosStamp) { localStorage.setItem(HOS_STAMP_KEY, data.hosStamp); setHOSStampState(data.hosStamp); }
    }).catch(() => undefined);
  }, []);

  const setStamp = (b64: string | null) => {
    setStampState(b64);
    if (b64) localStorage.setItem(STAMP_KEY, b64);
    else localStorage.removeItem(STAMP_KEY);
    void fetch('/api/leave/office-stamp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stamp: b64 }) });
  };

  const setSignature = (b64: string | null, name?: string | null) => {
    setSignatureState(b64);
    if (b64) localStorage.setItem(SIGNATURE_KEY, b64);
    else localStorage.removeItem(SIGNATURE_KEY);
    if (name) { localStorage.setItem(SIGNATURE_NAME_KEY, name); setSignatureNameState(name); }
    else if (!b64) { localStorage.removeItem(SIGNATURE_NAME_KEY); setSignatureNameState(null); }
    void fetch('/api/leave/office-stamp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ signature: b64, ...(name !== undefined ? { signatureName: name } : !b64 ? { signatureName: null } : {}) }) });
  };

  const setHOSStamp = (b64: string | null) => {
    setHOSStampState(b64);
    if (b64) localStorage.setItem(HOS_STAMP_KEY, b64);
    else localStorage.removeItem(HOS_STAMP_KEY);
    void fetch('/api/leave/office-stamp', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hosStamp: b64 }) });
  };

  return (
    <HRStampContext.Provider value={{ stamp, signature, signatureName, hosStamp, setStamp, setSignature, setHOSStamp }}>
      {children}
    </HRStampContext.Provider>
  );
}

export function useHRStamp() {
  const ctx = useContext(HRStampContext);
  if (!ctx) throw new Error('useHRStamp must be used within HRStampProvider');
  return ctx;
}
