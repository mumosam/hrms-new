'use client';
import { useState } from 'react';

const IMPORT_TEMPLATES = [
  { id: 'emp', label: 'Employees', fields: 'Staff No, Full Name, Department, Position, Job Group, Employment Type, Start Date, Email, Phone', icon: 'ri-team-line', color: 'bg-blue-50', iconColor: '#2563eb' },
  { id: 'dept', label: 'Departments', fields: 'Dept Code, Dept Name, Parent Dept, Budget Centre, HOD', icon: 'ri-organization-chart', color: 'bg-purple-50', iconColor: '#7c3aed' },
  { id: 'positions', label: 'Positions', fields: 'Position Code, Position Title, Department, Job Group, Min Salary, Max Salary', icon: 'ri-briefcase-line', color: 'bg-amber-50', iconColor: '#d97706' },
  { id: 'training', label: 'Training Records', fields: 'Employee ID, Course Name, Provider, Start Date, End Date, Certificate No, Expiry Date', icon: 'ri-graduation-cap-line', color: 'bg-teal-50', iconColor: '#0d9488' },
  { id: 'leave', label: 'Leave Balances', fields: 'Employee ID, Leave Type, Entitled Days, Used Days, Carried Over, Year', icon: 'ri-calendar-check-line', color: 'bg-green-50', iconColor: '#16a34a' },
];

const EXPORT_MODULES = [
  { id: 'employees', label: 'Employee Register', formats: ['Excel', 'CSV', 'PDF'], icon: 'ri-team-line' },
  { id: 'leave', label: 'Leave Records', formats: ['Excel', 'CSV', 'PDF'], icon: 'ri-calendar-check-line' },
  { id: 'training', label: 'Training Records', formats: ['Excel', 'CSV', 'PDF'], icon: 'ri-graduation-cap-line' },
  { id: 'disciplinary', label: 'Disciplinary Cases', formats: ['Excel', 'PDF'], icon: 'ri-scales-3-line' },
  { id: 'termination', label: 'Termination Register', formats: ['Excel', 'CSV', 'PDF'], icon: 'ri-user-unfollow-line' },
  { id: 'payroll', label: 'Payroll Summary', formats: ['Excel', 'PDF'], icon: 'ri-money-dollar-circle-line' },
  { id: 'performance', label: 'Performance Appraisals', formats: ['Excel', 'PDF'], icon: 'ri-bar-chart-line' },
  { id: 'audit', label: 'Audit Log', formats: ['CSV', 'PDF'], icon: 'ri-history-line' },
];

interface ImportPreviewRow {
  row: number;
  status: 'valid' | 'error' | 'warning';
  message: string;
  data: string;
}

const MOCK_PREVIEW: ImportPreviewRow[] = [
  { row: 1, status: 'valid', message: 'Row valid', data: 'UF013 | Margaret Achieng | Finance | Senior Finance Officer | Job Group G | Permanent | 01/03/2026' },
  { row: 2, status: 'valid', message: 'Row valid', data: 'UF014 | Collins Mwenda | ICT | ICT Intern | Job Group C | Contract | 01/04/2026' },
  { row: 3, status: 'warning', message: 'Department "Admin & HR" not found — will be created', data: 'UF015 | Winnie Awino | Admin & HR | HR Assistant | Job Group D | Permanent | 15/02/2026' },
  { row: 4, status: 'error', message: 'Duplicate Employee ID — UF001 already exists', data: 'UF001 | Jane Duplicate | Finance | Analyst | Job Group E | Permanent | 01/01/2026' },
  { row: 5, status: 'valid', message: 'Row valid', data: 'UF016 | Tom Githinji | Procurement | Procurement Assistant | Job Group D | Permanent | 01/04/2026' },
];

export default function ImportExportTab() {
  const [activeTab, setActiveTab] = useState<'import' | 'export' | 'gdpr'>('import');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const [toast, setToast] = useState('');
  const [gdprEmployee, setGdprEmployee] = useState('');
  const [gdprConfirm, setGdprConfirm] = useState(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleSimulateUpload = () => {
    if (!selectedTemplate) return;
    setShowPreview(true);
  };

  const handleImport = () => {
    setImporting(true);
    setTimeout(() => {
      setImporting(false);
      setImportDone(true);
      showToast('Import completed: 3 records added, 1 skipped (duplicate), 1 warning resolved.');
      setTimeout(() => setImportDone(false), 5000);
    }, 2000);
  };

  const handleExport = (module: string, format: string) => {
    showToast(`Exporting ${module} to ${format}...`);
  };

  const handleGDPR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gdprEmployee) return;
    showToast(`GDPR anonymization request for ${gdprEmployee} has been logged and queued for processing.`);
    setGdprEmployee('');
    setGdprConfirm(false);
  };

  const validCount = MOCK_PREVIEW.filter(r => r.status === 'valid').length;
  const errorCount = MOCK_PREVIEW.filter(r => r.status === 'error').length;
  const warnCount = MOCK_PREVIEW.filter(r => r.status === 'warning').length;

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <div className="w-5 h-5 flex items-center justify-center"><i className="ri-checkbox-circle-line text-lg"></i></div>
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="flex gap-2 p-1 bg-gray-100 rounded-xl w-fit">
        {[
          { key: 'import', label: 'Data Import', icon: 'ri-upload-2-line' },
          { key: 'export', label: 'Data Export', icon: 'ri-download-2-line' },
          { key: 'gdpr', label: 'GDPR Compliance', icon: 'ri-shield-user-line' },
        ].map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap transition-all ${activeTab === t.key ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            <div className="w-4 h-4 flex items-center justify-center"><i className={`${t.icon} text-sm`}></i></div>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'import' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 mb-1">Bulk Data Import</h3>
            <p className="text-xs text-gray-500 mb-4">Upload CSV or Excel files to import records. Data is validated before import.</p>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {IMPORT_TEMPLATES.map(tmpl => (
                <button key={tmpl.id} onClick={() => setSelectedTemplate(tmpl.id)}
                  className={`p-4 rounded-xl border-2 text-left cursor-pointer transition-all ${selectedTemplate === tmpl.id ? 'border-pink-400 bg-pink-50' : 'border-gray-100 hover:border-gray-200'} ${tmpl.color}`}>
                  <div className="w-9 h-9 flex items-center justify-center rounded-xl bg-white shadow-sm mb-2">
                    <i className={`${tmpl.icon} text-xl`} style={{ color: tmpl.iconColor }}></i>
                  </div>
                  <p className="text-sm font-bold text-gray-800">{tmpl.label}</p>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{tmpl.fields}</p>
                </button>
              ))}
            </div>

            {selectedTemplate && (
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl">
                  <div className="w-8 h-8 flex items-center justify-center"><i className="ri-information-line text-blue-600 text-xl"></i></div>
                  <div>
                    <p className="text-sm font-semibold text-blue-800">Template: {IMPORT_TEMPLATES.find(t => t.id === selectedTemplate)?.label}</p>
                    <p className="text-xs text-blue-600">Fields: {IMPORT_TEMPLATES.find(t => t.id === selectedTemplate)?.fields}</p>
                  </div>
                  <button className="ml-auto px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 text-xs font-medium cursor-pointer whitespace-nowrap hover:bg-blue-100">
                    Download Template
                  </button>
                </div>

                <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center hover:border-pink-300 transition-colors cursor-pointer"
                  onClick={handleSimulateUpload}>
                  <div className="w-12 h-12 flex items-center justify-center mx-auto mb-3"><i className="ri-upload-cloud-2-line text-4xl text-gray-400"></i></div>
                  <p className="text-sm font-semibold text-gray-700">Click to simulate file upload</p>
                  <p className="text-xs text-gray-400 mt-1">Supported: CSV, XLSX • Max file size: 10MB</p>
                </div>
              </div>
            )}
          </div>

          {showPreview && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-gray-800">Import Preview — Validation Results</h3>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-700 font-medium">{validCount} Valid</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-medium">{warnCount} Warning</span>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-red-100 text-red-700 font-medium">{errorCount} Error</span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {MOCK_PREVIEW.map(row => (
                  <div key={row.row} className={`flex items-start gap-3 p-3 rounded-xl ${row.status === 'valid' ? 'bg-green-50' : row.status === 'warning' ? 'bg-amber-50' : 'bg-red-50'}`}>
                    <div className="w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className={`${row.status === 'valid' ? 'ri-checkbox-circle-line text-green-600' : row.status === 'warning' ? 'ri-alert-line text-amber-600' : 'ri-close-circle-line text-red-600'} text-lg`}></i>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-gray-700">Row {row.row}: {row.message}</p>
                      <p className="text-xs text-gray-500 mt-0.5 font-mono">{row.data}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowPreview(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 cursor-pointer">
                  Cancel Import
                </button>
                <button onClick={handleImport} disabled={importing}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer flex items-center justify-center gap-2"
                  style={{ background: '#b828a0' }}>
                  {importing ? <><i className="ri-loader-4-line animate-spin"></i> Importing...</> : `Import ${validCount + warnCount} Records (skip ${errorCount} errors)`}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'export' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-1">Data Export</h3>
          <p className="text-xs text-gray-500 mb-5">Export records from any module in Excel, CSV, or PDF format.</p>

          <div className="grid grid-cols-2 gap-4">
            {EXPORT_MODULES.map(mod => (
              <div key={mod.id} className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50/50 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 flex items-center justify-center rounded-xl bg-pink-50">
                    <i className={`${mod.icon} text-lg`} style={{ color: '#b828a0' }}></i>
                  </div>
                  <p className="text-sm font-bold text-gray-800">{mod.label}</p>
                </div>
                <div className="flex gap-2">
                  {mod.formats.map(fmt => (
                    <button key={fmt} onClick={() => handleExport(mod.label, fmt)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap border border-gray-200 text-gray-600 hover:bg-gray-100 transition-all">
                      <div className="w-3 h-3 flex items-center justify-center">
                        <i className={`${fmt === 'PDF' ? 'ri-file-pdf-line' : fmt === 'Excel' ? 'ri-file-excel-line' : 'ri-file-text-line'} text-xs`}></i>
                      </div>
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'gdpr' && (
        <div className="space-y-4">
          <div className="p-5 bg-blue-50 border border-blue-200 rounded-xl">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 flex items-center justify-center flex-shrink-0"><i className="ri-shield-check-line text-blue-600 text-xl"></i></div>
              <div>
                <p className="text-sm font-bold text-blue-800">GDPR Data Compliance</p>
                <p className="text-xs text-blue-700 mt-1">This system supports the Right to be Forgotten. Anonymizing an employee removes all personally identifiable information while preserving statistical records. All anonymization requests are logged in the audit trail. This action is irreversible.</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 mb-4">Right to be Forgotten — Employee Data Anonymization</h3>
            <form onSubmit={handleGDPR} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Employee ID or Name</label>
                <input value={gdprEmployee} onChange={e => setGdprEmployee(e.target.value)} required
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="e.g. UF001 or Jane Mwangi" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Reason for Request</label>
                <textarea rows={3} maxLength={500} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none resize-none" placeholder="Legal basis for data erasure request..." />
              </div>
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                <input type="checkbox" id="gdpr-confirm" checked={gdprConfirm} onChange={e => setGdprConfirm(e.target.checked)} className="cursor-pointer" required />
                <label htmlFor="gdpr-confirm" className="text-xs text-red-800 font-medium cursor-pointer">I understand this action is irreversible. All PII will be anonymized and cannot be recovered.</label>
              </div>
              <button type="submit" disabled={!gdprConfirm}
                className="w-full py-3 rounded-xl text-white text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: '#dc2626' }}>
                Submit Anonymization Request
              </button>
            </form>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-bold text-gray-800 mb-3">Data Retention Policies</h3>
            <div className="space-y-2">
              {[
                { label: 'Employee Records', retention: '7 years after termination', law: 'Kenya Employment Act' },
                { label: 'Payroll Records', retention: '7 years', law: 'Kenya Revenue Authority' },
                { label: 'Disciplinary Records', retention: '5 years after case closure', law: 'Organizational Policy' },
                { label: 'Audit Logs', retention: '7 years', law: 'Data Protection Act 2019' },
                { label: 'Training Records', retention: '5 years', law: 'Organizational Policy' },
                { label: 'Leave Records', retention: '3 years', law: 'Kenya Employment Act' },
              ].map(r => (
                <div key={r.label} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-gray-700">{r.label}</p>
                    <p className="text-xs text-gray-400">{r.law}</p>
                  </div>
                  <span className="text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-1 rounded-full">{r.retention}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
