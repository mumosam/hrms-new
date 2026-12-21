'use client';
import { useEffect, useState } from 'react';
import { TrainingRecord, CertStatus } from './trainingModuleData';
import { formatDateOnly } from '../../../lib/dateOnly';

const CERT_STATUS_COLORS: Record<CertStatus, string> = {
  Submitted: 'bg-green-100 text-green-700',
  Pending: 'bg-yellow-100 text-yellow-700',
  Missing: 'bg-red-100 text-red-700',
};

export default function TrainingRecordsTab() {
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('All');
  const [filterCert, setFilterCert] = useState('All');
  const [uploadModal, setUploadModal] = useState<TrainingRecord | null>(null);
  const [uploadForm, setUploadForm] = useState({ issueDate: '', expiryDate: '' });
  const [reminderToast, setReminderToast] = useState('');

  useEffect(() => {
    const loadRecords = () => fetch('/api/training/records')
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load training records.');
        setRecords(Array.isArray(result) ? result.map((row: any) => ({
          ...row,
          completionDate: formatDateOnly(row.completionDate),
          certUploadDate: row.certUploadDate ? formatDateOnly(row.certUploadDate) : undefined,
          expiryDate: row.expiryDate ? formatDateOnly(row.expiryDate) : undefined,
          certStatus: (['Submitted', 'Pending', 'Missing'].includes(row.certStatus) ? row.certStatus : 'Missing') as CertStatus,
          hoursAwarded: Number(row.hoursAwarded) || 0,
          cost: Number(row.cost) || 0,
          daysSinceCompletion: Math.max(0, Math.floor((Date.now() - new Date(row.completionDate).getTime()) / 86400000)),
          daysToExpiry: row.expiryDate ? Math.ceil((new Date(row.expiryDate).getTime() - Date.now()) / 86400000) : undefined,
        })) : []);
      })
      .catch(error => showToast(error instanceof Error ? error.message : 'Unable to load training records.'));
    loadRecords();
    window.addEventListener('focus', loadRecords);
    return () => window.removeEventListener('focus', loadRecords);
  }, []);

  const showToast = (msg: string) => { setReminderToast(msg); setTimeout(() => setReminderToast(''), 3000); };

  const openTrainingFile = async (recordId: string, kind: 'certificate' | 'report') => {
    const tab = window.open('about:blank', '_blank');
    if (!tab) { showToast('Allow pop-ups to open this training document.'); return; }
    try {
      const response = await fetch(`/api/training/records/${encodeURIComponent(recordId)}/file?kind=${kind}`, { credentials: 'same-origin' });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error || 'The training document could not be opened.');
      }
      const blob = await response.blob();
      if (blob.type === 'application/pdf') {
        const header = new Uint8Array(await blob.slice(0, 1024).arrayBuffer());
        const pdfHeader = new TextDecoder('latin1').decode(header);
        if (!pdfHeader.includes('%PDF-')) throw new Error('The saved file is not a valid PDF. Please ask the employee to upload it again.');
      }
      const url = URL.createObjectURL(blob);
      tab.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      tab.close();
      showToast(error instanceof Error ? error.message : 'The training document could not be opened.');
    }
  };

  const depts = ['All', ...Array.from(new Set(records.map(r => r.dept)))];

  const filtered = records.filter(r =>
    (filterDept === 'All' || r.dept === filterDept) &&
    (filterCert === 'All' || r.certStatus === filterCert) &&
    (r.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      r.courseName.toLowerCase().includes(search.toLowerCase()))
  );

  const submitted = records.filter(r => r.certStatus === 'Submitted').length;
  const pending = records.filter(r => r.certStatus === 'Pending').length;
  const missing = records.filter(r => r.certStatus === 'Missing').length;
  const expiringSoon = records.filter(r => r.daysToExpiry !== undefined && r.daysToExpiry <= 30).length;

  const handleUpload = () => {
    if (!uploadModal) return;
    setRecords(prev => prev.map(r => r.id === uploadModal.id
      ? {
        ...r,
        certStatus: 'Submitted' as CertStatus,
        certUploadDate: new Date().toISOString().split('T')[0],
        expiryDate: uploadForm.expiryDate || r.expiryDate,
      }
      : r
    ));
    showToast(`Certificate uploaded for ${uploadModal.employeeName}`);
    setUploadModal(null);
    setUploadForm({ issueDate: '', expiryDate: '' });
  };

  const handleReminder = (r: TrainingRecord) => {
    showToast(`Reminder sent to ${r.employeeName} to upload certificate for "${r.courseName}"`);
  };

  return (
    <div className="space-y-5">
      {reminderToast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">{reminderToast}</div>
      )}

      {(missing > 0 || expiringSoon > 0) && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 flex items-center justify-center">
              <i className="ri-alarm-warning-line text-red-600"></i>
            </div>
            <h4 className="text-sm font-bold text-red-700">Certificate Alerts</h4>
          </div>
          <div className="flex flex-wrap gap-3">
            {missing > 0 && (
              <span className="px-3 py-1.5 bg-red-100 border border-red-200 rounded-lg text-xs font-semibold text-red-700">
                {missing} certificate(s) missing (&gt;7 days)
              </span>
            )}
            {expiringSoon > 0 && (
              <span className="px-3 py-1.5 bg-orange-100 border border-orange-200 rounded-lg text-xs font-semibold text-orange-700">
                {expiringSoon} certificate(s) expiring within 30 days
              </span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Records', value: records.length, icon: 'ri-history-line', color: 'text-blue-600 bg-blue-50' },
          { label: 'Certificates Submitted', value: submitted, icon: 'ri-award-line', color: 'text-green-600 bg-green-50' },
          { label: 'Pending Upload', value: pending, icon: 'ri-time-line', color: 'text-yellow-600 bg-yellow-50' },
          { label: 'Missing (>7 days)', value: missing, icon: 'ri-close-circle-line', color: 'text-red-600 bg-red-50' },
        ].map(({ label, value, icon, color }) => (
          <div key={label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
              <i className={`${icon} text-lg`}></i>
            </div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {depts.map(d => (
              <button key={d} onClick={() => setFilterDept(d)}
                className="px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap transition-all"
                style={filterDept === d ? { background: '#b22698', color: 'white' } : { background: '#f3f4f6', color: '#6b7280' }}>
                {d}
              </button>
            ))}
            <div className="w-px h-4 bg-gray-200"></div>
            {(['All', 'Submitted', 'Pending', 'Missing'] as const).map(s => (
              <button key={s} onClick={() => setFilterCert(s)}
                className="px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap transition-all"
                style={filterCert === s ? { background: '#374151', color: 'white' } : { background: '#f3f4f6', color: '#6b7280' }}>
                {s}
              </button>
            ))}
          </div>
          <div className="relative">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..."
              className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-1.5 text-sm w-44 outline-none" />
            <div className="w-4 h-4 flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2">
              <i className="ri-search-line text-gray-400 text-sm"></i>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Employee', 'Department', 'Course', 'Completion Date', 'Certificate Status', 'Certificate', 'Training report'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const isMissing = r.certStatus === 'Missing';
                return (
                  <tr key={r.id} className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${isMissing && r.daysSinceCompletion > 7 ? 'bg-red-50/40' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-800">{r.employeeName}</p>
                      <p className="text-xs text-gray-400">{r.employeeId}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.dept}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-[180px]">
                      <p className="truncate">{r.courseName}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.completionDate}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${CERT_STATUS_COLORS[r.certStatus]}`}>
                        {r.certStatus}
                      </span>
                      {r.certStatus === 'Missing' && r.daysSinceCompletion > 7 && (
                        <p className="text-xs text-red-500 mt-0.5">{r.daysSinceCompletion}d since completion</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {r.hasCertFile ? <button type="button" onClick={() => void openTrainingFile(r.id, 'certificate')} className="flex items-center gap-1 text-xs font-medium whitespace-nowrap hover:underline" style={{ color: '#b22698' }}><i className="ri-external-link-line"></i>View certificate</button> : r.invalidCertFile ? <span className="text-xs font-medium text-red-600">Invalid file — re-upload required</span> : <span className="text-xs text-gray-400">{r.certStatus === 'Submitted' ? 'Certificate file unavailable' : '—'}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {r.hasReportFile ? <button type="button" onClick={() => void openTrainingFile(r.id, 'report')} className="text-xs font-medium whitespace-nowrap hover:underline" style={{ color: '#b22698' }}>View report</button> : r.invalidReportFile ? <span className="text-xs font-medium text-red-600">Invalid file — re-upload required</span> : <span className="text-xs text-gray-400">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-10 text-gray-400 text-sm">No training records found</div>
          )}
        </div>
      </div>

      {uploadModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between" style={{ background: '#b22698' }}>
              <div>
                <h2 className="text-white font-bold text-lg">Upload Certificate (On Behalf)</h2>
                <p className="text-pink-200 text-sm">{uploadModal.employeeName}</p>
              </div>
              <button onClick={() => setUploadModal(null)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <i className="ri-close-line text-white text-xl"></i>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm font-semibold text-gray-800">{uploadModal.courseName}</p>
                <p className="text-xs text-gray-500 mt-1">Completed: {uploadModal.completionDate}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Certificate File (PDF/JPG/PNG)</label>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-pink-300 transition-colors">
                  <div className="w-10 h-10 flex items-center justify-center mx-auto mb-2">
                    <i className="ri-upload-cloud-2-line text-3xl text-gray-300"></i>
                  </div>
                  <p className="text-sm text-gray-500">Click to upload or drag & drop</p>
                  <p className="text-xs text-gray-400 mt-1">PDF, JPG, PNG — max 10MB</p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Issue Date</label>
                <input type="date" value={uploadForm.issueDate} onChange={e => setUploadForm(p => ({ ...p, issueDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-pink-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Date (optional)</label>
                <input type="date" value={uploadForm.expiryDate} onChange={e => setUploadForm(p => ({ ...p, expiryDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-pink-400" />
              </div>
              <div className="flex gap-3">
                <button onClick={handleUpload}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer hover:opacity-90"
                  style={{ background: '#b22698' }}>
                  Upload Certificate
                </button>
                <button onClick={() => setUploadModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold cursor-pointer hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
