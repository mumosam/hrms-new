'use client';
import { useState } from 'react';
import { useNotifications } from '../../../lib/notificationsContext';

const TEMPLATES = [
  { id: 'tmpl-001', name: 'Training Enrollment Confirmation', trigger: 'On employee enrollment to training', channel: 'In-App + Email', active: true, category: 'Training' },
  { id: 'tmpl-002', name: 'Training Approval/Rejection', trigger: 'When training request status changes', channel: 'In-App + Email', active: true, category: 'Training' },
  { id: 'tmpl-003', name: '7-Day Training Reminder', trigger: '7 days before training start date', channel: 'In-App + Email', active: true, category: 'Training' },
  { id: 'tmpl-004', name: 'Post-Training Survey', trigger: '1 hour after training end date', channel: 'Email', active: true, category: 'Training' },
  { id: 'tmpl-005', name: 'Certificate Expiry – 30 Days', trigger: '30 days before certificate expiry', channel: 'In-App + Email', active: true, category: 'Training' },
  { id: 'tmpl-006', name: 'Certificate Expiry – 7 Days', trigger: '7 days before certificate expiry', channel: 'In-App + Email + SMS', active: true, category: 'Training' },
  { id: 'tmpl-007', name: 'Disciplinary Hearing Invitation', trigger: 'When hearing is scheduled', channel: 'Email', active: true, category: 'Disciplinary' },
  { id: 'tmpl-008', name: 'Grade Change Approval Request', trigger: 'When grade change is proposed', channel: 'In-App', active: true, category: 'Grading' },
  { id: 'tmpl-009', name: 'Termination Clearance Pending', trigger: 'When termination clearance is assigned', channel: 'In-App + Email', active: true, category: 'Termination' },
  { id: 'tmpl-010', name: 'Leave Request Submitted', trigger: 'When employee submits leave request', channel: 'In-App', active: true, category: 'Leave' },
  { id: 'tmpl-011', name: 'Leave Approved/Rejected', trigger: 'When leave status changes', channel: 'In-App + Email', active: true, category: 'Leave' },
  { id: 'tmpl-012', name: 'Contract Expiry – 30 Days', trigger: '30 days before contract end date', channel: 'In-App + Email', active: true, category: 'Employees' },
  { id: 'tmpl-013', name: 'Daily Activity Digest', trigger: 'Daily at 8:00 AM', channel: 'Email', active: false, category: 'System' },
  { id: 'tmpl-014', name: 'High Turnover Department Alert', trigger: 'When dept turnover exceeds 10% threshold', channel: 'In-App + Email', active: true, category: 'Termination' },
  { id: 'tmpl-015', name: 'Appraisal Cycle Reminder', trigger: '14 days before appraisal deadline', channel: 'In-App + Email', active: true, category: 'Performance' },
];

const SMTP_CONFIG = {
  host: 'smtp.uwezo.go.ke',
  port: '587',
  encryption: 'TLS',
  username: 'noreply@uwezo.go.ke',
  fromName: 'Uwezo Fund HRMS',
  dailyDigest: false,
  digestTime: '08:00',
};

const CATEGORY_COLORS: Record<string, string> = {
  Training: 'bg-blue-100 text-blue-700',
  Disciplinary: 'bg-red-100 text-red-700',
  Grading: 'bg-amber-100 text-amber-700',
  Termination: 'bg-orange-100 text-orange-700',
  Leave: 'bg-green-100 text-green-700',
  Employees: 'bg-purple-100 text-purple-700',
  System: 'bg-gray-100 text-gray-600',
  Performance: 'bg-teal-100 text-teal-700',
};

export default function NotificationsEngineTab() {
  const { notifications, addNotification } = useNotifications();
  const [templates, setTemplates] = useState(TEMPLATES);
  const [smtp, setSmtp] = useState(SMTP_CONFIG);
  const [activeSection, setActiveSection] = useState<'templates' | 'smtp' | 'preview'>('templates');
  const [filterCat, setFilterCat] = useState('All');
  const [toast, setToast] = useState('');
  const [testSent, setTestSent] = useState(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const toggleTemplate = (id: string) => {
    setTemplates(t => t.map(tmpl => tmpl.id === id ? { ...tmpl, active: !tmpl.active } : tmpl));
  };

  const categories = ['All', ...Array.from(new Set(templates.map(t => t.category)))];
  const filtered = templates.filter(t => filterCat === 'All' || t.category === filterCat);

  const sendTest = () => {
    addNotification({ type: 'system', title: 'Test Notification', message: 'This is a test notification from the Notifications Engine. SMTP configuration is working correctly.', alertType: 'info' });
    setTestSent(true);
    showToast('Test notification sent successfully!');
    setTimeout(() => setTestSent(false), 5000);
  };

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
          { key: 'templates', label: 'Notification Templates', icon: 'ri-notification-3-line' },
          { key: 'smtp', label: 'SMTP Configuration', icon: 'ri-mail-settings-line' },
          { key: 'preview', label: 'Recent Activity', icon: 'ri-history-line' },
        ].map(s => (
          <button key={s.key} onClick={() => setActiveSection(s.key as any)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap transition-all ${activeSection === s.key ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            <div className="w-4 h-4 flex items-center justify-center"><i className={`${s.icon} text-sm`}></i></div>
            {s.label}
          </button>
        ))}
      </div>

      {activeSection === 'templates' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-800">Notification Templates</h3>
              <p className="text-xs text-gray-500 mt-0.5">{templates.filter(t => t.active).length} of {templates.length} active</p>
            </div>
            <button onClick={() => showToast('Template settings saved!')} className="px-4 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap" style={{ background: '#b828a0' }}>
              Save Changes
            </button>
          </div>

          <div className="flex gap-2 mb-4 flex-wrap">
            {categories.map(c => (
              <button key={c} onClick={() => setFilterCat(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap transition-all ${filterCat === c ? 'text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                style={filterCat === c ? { background: '#b828a0' } : {}}>
                {c}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filtered.map(tmpl => (
              <div key={tmpl.id} className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl hover:bg-gray-50/50 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-gray-800">{tmpl.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[tmpl.category]}`}>{tmpl.category}</span>
                  </div>
                  <p className="text-xs text-gray-500">Trigger: {tmpl.trigger}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="w-3 h-3 flex items-center justify-center"><i className="ri-send-plane-line text-xs text-gray-400"></i></div>
                    <p className="text-xs text-gray-400">Channel: {tmpl.channel}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${tmpl.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {tmpl.active ? 'Active' : 'Inactive'}
                  </span>
                  <button onClick={() => toggleTemplate(tmpl.id)}
                    className={`relative w-11 h-6 rounded-full transition-all cursor-pointer flex-shrink-0 ${tmpl.active ? '' : 'bg-gray-200'}`}
                    style={tmpl.active ? { background: 'linear-gradient(135deg, #b828a0, #8a1e78)' } : {}}>
                    <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all" style={tmpl.active ? { left: '22px' } : { left: '2px' }}></div>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSection === 'smtp' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-800">Email (SMTP) Configuration</h3>
              <p className="text-xs text-gray-500 mt-0.5">Configure outbound email delivery settings</p>
            </div>
            <button onClick={sendTest} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer whitespace-nowrap transition-all" style={{ borderColor: '#b828a0', color: '#b828a0' }}>
              <div className="w-4 h-4 flex items-center justify-center"><i className="ri-send-plane-line text-sm"></i></div>
              {testSent ? 'Sent!' : 'Send Test Email'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-5">
            {[
              { label: 'SMTP Host', key: 'host', placeholder: 'smtp.example.com' },
              { label: 'Port', key: 'port', placeholder: '587' },
              { label: 'Username', key: 'username', placeholder: 'noreply@example.com' },
              { label: 'From Name', key: 'fromName', placeholder: 'HR System' },
            ].map(f => (
              <div key={f.key}>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{f.label}</label>
                <input value={(smtp as any)[f.key]} onChange={e => setSmtp(s => ({ ...s, [f.key]: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder={f.placeholder} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Encryption</label>
              <div className="flex gap-2">
                {['None', 'TLS', 'SSL'].map(enc => (
                  <button key={enc} onClick={() => setSmtp(s => ({ ...s, encryption: enc }))}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all ${smtp.encryption === enc ? 'text-white' : 'bg-gray-100 text-gray-600'}`}
                    style={smtp.encryption === enc ? { background: '#b828a0' } : {}}>
                    {enc}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
              <input type="password" defaultValue="••••••••••" className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none" placeholder="SMTP Password" />
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl mb-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-gray-700">Daily Digest Email</p>
                <p className="text-xs text-gray-500">Send a daily summary of all HR activities to administrators</p>
              </div>
              <button onClick={() => setSmtp(s => ({ ...s, dailyDigest: !s.dailyDigest }))}
                className={`relative w-11 h-6 rounded-full transition-all cursor-pointer flex-shrink-0 ${smtp.dailyDigest ? '' : 'bg-gray-200'}`}
                style={smtp.dailyDigest ? { background: 'linear-gradient(135deg, #b828a0, #8a1e78)' } : {}}>
                <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all" style={smtp.dailyDigest ? { left: '22px' } : { left: '2px' }}></div>
              </button>
            </div>
            {smtp.dailyDigest && (
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-gray-600">Digest Time</label>
                <input type="time" value={smtp.digestTime} onChange={e => setSmtp(s => ({ ...s, digestTime: e.target.value }))}
                  className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none" />
              </div>
            )}
          </div>

          <button onClick={() => showToast('SMTP configuration saved!')} className="px-6 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer whitespace-nowrap" style={{ background: '#b828a0' }}>
            Save SMTP Settings
          </button>
        </div>
      )}

      {activeSection === 'preview' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-800 mb-4">Recent Notifications Sent</h3>
          <div className="space-y-2">
            {notifications.slice(0, 10).map(n => (
              <div key={n.id} className="flex items-start gap-3 p-3.5 border border-gray-100 rounded-xl">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${n.read ? 'bg-gray-100' : 'bg-pink-100'}`}>
                  <i className={`ri-notification-3-line text-sm ${n.read ? 'text-gray-400' : ''}`} style={!n.read ? { color: '#b828a0' } : {}}></i>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-gray-700">{n.title}</p>
                    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${n.read ? 'bg-gray-100 text-gray-400' : 'bg-green-100 text-green-700'}`}>{n.read ? 'Read' : 'Unread'}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{n.timestamp}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
