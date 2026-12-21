'use client';
import { useState } from 'react';

const ACTIVE_SESSIONS = [
  { id: 's1', user: 'System Administrator', role: 'HR Super Admin', ip: '196.201.214.10', device: 'Chrome / Windows 11', location: 'Nairobi, Kenya', loginTime: '2026-04-14 09:15', lastActive: '2026-04-14 11:42', current: true },
  { id: 's2', user: 'HR Manager', role: 'HR Manager', ip: '196.201.214.22', device: 'Firefox / macOS', location: 'Nairobi, Kenya', loginTime: '2026-04-14 08:30', lastActive: '2026-04-14 11:35', current: false },
  { id: 's3', user: 'Jane Mwangi', role: 'Employee', ip: '197.232.10.45', device: 'Mobile Safari / iOS', location: 'Kiambu, Kenya', loginTime: '2026-04-14 10:05', lastActive: '2026-04-14 10:18', current: false },
];

const FAILED_LOGINS = [
  { user: 'Unknown', ip: '41.89.64.120', attempts: 3, time: '2026-04-14 08:55', status: 'Blocked' },
  { user: 'admin', ip: '196.201.100.5', attempts: 2, time: '2026-04-13 23:12', status: 'Warning' },
  { user: 'hr.manager', ip: '10.0.0.88', attempts: 1, time: '2026-04-13 16:30', status: 'Active' },
];

export default function SecurityTab() {
  const [sessions, setSessions] = useState(ACTIVE_SESSIONS);
  const [toast, setToast] = useState('');
  const [secConfig, setSecConfig] = useState({
    sessionTimeout: '30',
    maxLoginAttempts: '5',
    lockoutDuration: '15',
    minPasswordLength: '8',
    requireUppercase: true,
    requireNumber: true,
    requireSpecial: true,
    passwordExpiry: '90',
    twoFAAdmin: false,
    httpsOnly: true,
    encryptionAtRest: true,
  });

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const revokeSession = (id: string) => {
    setSessions(s => s.filter(sess => sess.id !== id));
    showToast('Session revoked successfully.');
  };

  const revokeAll = () => {
    setSessions(s => s.filter(sess => sess.current));
    showToast('All other sessions have been revoked.');
  };

  const passwordStrength = () => {
    const len = parseInt(secConfig.minPasswordLength) >= 12 ? 2 : 1;
    const extras = [secConfig.requireUppercase, secConfig.requireNumber, secConfig.requireSpecial].filter(Boolean).length;
    const total = len + extras;
    if (total >= 5) return { label: 'Very Strong', color: 'bg-green-500', width: '100%' };
    if (total >= 4) return { label: 'Strong', color: 'bg-blue-500', width: '80%' };
    if (total >= 3) return { label: 'Moderate', color: 'bg-amber-500', width: '60%' };
    return { label: 'Weak', color: 'bg-red-500', width: '40%' };
  };

  const strength = passwordStrength();

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <div className="w-5 h-5 flex items-center justify-center"><i className="ri-checkbox-circle-line text-lg"></i></div>
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Active Sessions', value: sessions.length, icon: 'ri-user-heart-line', color: 'text-blue-700', bg: 'bg-blue-50', iconColor: '#2563eb' },
          { label: 'Failed Logins (24h)', value: FAILED_LOGINS.reduce((a, b) => a + b.attempts, 0), icon: 'ri-error-warning-line', color: 'text-red-700', bg: 'bg-red-50', iconColor: '#dc2626' },
          { label: 'Security Level', value: strength.label, icon: 'ri-shield-check-line', color: 'text-green-700', bg: 'bg-green-50', iconColor: '#16a34a' },
          { label: 'Encryption', value: 'AES-256', icon: 'ri-lock-password-line', color: 'text-purple-700', bg: 'bg-purple-50', iconColor: '#7c3aed' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 flex items-center gap-3`}>
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-white shadow-sm">
              <i className={`${s.icon} text-xl`} style={{ color: s.iconColor }}></i>
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-4">Password Policy</h3>
          <div className="space-y-4">
            {[
              { label: 'Minimum Password Length', key: 'minPasswordLength', type: 'number', suffix: 'characters' },
              { label: 'Password Expiry', key: 'passwordExpiry', type: 'number', suffix: 'days (0 = never)' },
              { label: 'Session Timeout', key: 'sessionTimeout', type: 'number', suffix: 'minutes of inactivity' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
                <div className="flex items-center gap-2">
                  <input type={f.type} value={(secConfig as any)[f.key]}
                    onChange={e => setSecConfig(c => ({ ...c, [f.key]: e.target.value }))}
                    className="w-24 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none text-center" />
                  <span className="text-xs text-gray-500">{f.suffix}</span>
                </div>
              </div>
            ))}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-600">Password Requirements</p>
              {[
                { key: 'requireUppercase', label: 'Require uppercase letter (A-Z)' },
                { key: 'requireNumber', label: 'Require number (0-9)' },
                { key: 'requireSpecial', label: 'Require special character (!@#$...)' },
              ].map(r => (
                <label key={r.key} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={(secConfig as any)[r.key]} onChange={e => setSecConfig(c => ({ ...c, [r.key]: e.target.checked }))} className="cursor-pointer" />
                  <span className="text-sm text-gray-600">{r.label}</span>
                </label>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-600 mb-2">Password Strength Preview</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full ${strength.color} rounded-full transition-all`} style={{ width: strength.width }}></div>
                </div>
                <span className="text-xs font-semibold text-gray-600">{strength.label}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-4">Login & Access Controls</h3>
          <div className="space-y-4">
            {[
              { label: 'Max Login Attempts', key: 'maxLoginAttempts', type: 'number', suffix: 'attempts before lockout' },
              { label: 'Account Lockout Duration', key: 'lockoutDuration', type: 'number', suffix: 'minutes' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
                <div className="flex items-center gap-2">
                  <input type={f.type} value={(secConfig as any)[f.key]}
                    onChange={e => setSecConfig(c => ({ ...c, [f.key]: e.target.value }))}
                    className="w-24 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none text-center" />
                  <span className="text-xs text-gray-500">{f.suffix}</span>
                </div>
              </div>
            ))}

            <div className="space-y-3">
              {[
                { key: 'twoFAAdmin', label: '2FA Required for HR Admin', desc: 'Two-factor authentication for admin accounts', color: 'amber' },
                { key: 'httpsOnly', label: 'HTTPS Only', desc: 'Enforce secure connections (SSL/TLS)', color: 'green' },
                { key: 'encryptionAtRest', label: 'Data Encryption at Rest', desc: 'AES-256 encryption for stored data', color: 'green' },
              ].map(opt => (
                <div key={opt.key} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">{opt.label}</p>
                    <p className="text-xs text-gray-500">{opt.desc}</p>
                  </div>
                  <button onClick={() => setSecConfig(c => ({ ...c, [opt.key]: !(c as any)[opt.key] }))}
                    className={`relative w-11 h-6 rounded-full transition-all cursor-pointer flex-shrink-0 ${(secConfig as any)[opt.key] ? '' : 'bg-gray-200'}`}
                    style={(secConfig as any)[opt.key] ? { background: 'linear-gradient(135deg, #b828a0, #8a1e78)' } : {}}>
                    <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all" style={(secConfig as any)[opt.key] ? { left: '22px' } : { left: '2px' }}></div>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <button onClick={() => showToast('Security settings saved!')} className="mt-4 w-full py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap" style={{ background: '#b828a0' }}>
            Save Security Settings
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800">Active Sessions</h3>
          <button onClick={revokeAll} className="text-sm text-red-600 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer whitespace-nowrap font-medium">
            Revoke All Others
          </button>
        </div>
        <div className="space-y-2">
          {sessions.map(sess => (
            <div key={sess.id} className={`flex items-center gap-4 p-4 rounded-xl border ${sess.current ? 'border-pink-200 bg-pink-50/30' : 'border-gray-100'}`}>
              <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-pink-100 flex-shrink-0">
                <i className="ri-user-heart-line text-xl" style={{ color: '#b828a0' }}></i>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-gray-800">{sess.user}</p>
                  {sess.current && <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 font-medium">Current Session</span>}
                  <span className="text-xs text-gray-400">{sess.role}</span>
                </div>
                <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                  <span>{sess.device}</span>
                  <span>•</span>
                  <span>{sess.ip}</span>
                  <span>•</span>
                  <span>{sess.location}</span>
                  <span>•</span>
                  <span>Last active: {sess.lastActive}</span>
                </div>
              </div>
              {!sess.current && (
                <button onClick={() => revokeSession(sess.id)} className="text-xs text-red-500 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 cursor-pointer whitespace-nowrap">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h3 className="font-bold text-gray-800 mb-4">Recent Failed Login Attempts</h3>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              {['Username', 'IP Address', 'Attempts', 'Time', 'Status'].map(h => (
                <th key={h} className="text-left py-2 px-3 text-xs font-semibold text-gray-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FAILED_LOGINS.map((f, i) => (
              <tr key={i} className="border-b border-gray-50">
                <td className="py-3 px-3 text-sm font-medium text-gray-700">{f.user}</td>
                <td className="py-3 px-3 text-sm font-mono text-gray-600">{f.ip}</td>
                <td className="py-3 px-3">
                  <span className={`text-sm font-bold ${f.attempts >= 3 ? 'text-red-600' : 'text-amber-600'}`}>{f.attempts}</span>
                </td>
                <td className="py-3 px-3 text-xs text-gray-500">{f.time}</td>
                <td className="py-3 px-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${f.status === 'Blocked' ? 'bg-red-100 text-red-700' : f.status === 'Warning' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>{f.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
