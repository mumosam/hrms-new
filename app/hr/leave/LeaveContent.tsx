'use client';
import { useState } from 'react';
import HRLayout from '../../../components/HRLayout';
import { useAuth } from '../../../lib/authContext';
import { useLeaveStore } from '../../../lib/leaveStore';
import LeaveStatsBar from './LeaveStatsBar';
import LeaveRequestsTab from './LeaveRequestsTab';
import LeaveBalanceTab from './LeaveBalanceTab';
import LeaveCalendarTab from './LeaveCalendarTab';
import LeavePolicyTab from './LeavePolicyTab';
import HRStampSection from './HRStampSection';

type TabKey = 'requests' | 'balances' | 'calendar' | 'policy' | 'signature';
const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: 'requests', label: 'Leave Requests', icon: 'ri-file-list-3-line' },
  { key: 'balances', label: 'Leave Balances', icon: 'ri-wallet-3-line' },
  { key: 'calendar', label: 'Calendar', icon: 'ri-calendar-2-line' },
  { key: 'policy', label: 'Leave Policy', icon: 'ri-settings-3-line' },
  { key: 'signature', label: 'Signature', icon: 'ri-quill-pen-line' },
];

export default function LeaveContent() {
  const { user } = useAuth();
  const { requests, setRequests } = useLeaveStore();
  const [activeTab, setActiveTab] = useState<TabKey>('requests');
  const [showReviewRequested, setShowReviewRequested] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const pendingCount = requests.filter(r => r.status === 'Pending' || r.status === 'HOS Approved').length;

  return (
    <HRLayout title="Leave Management" breadcrumb="HR">
      {toast && <div className={`fixed top-5 right-5 z-[100] px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>{toast.msg}</div>}
      <LeaveStatsBar requests={requests} onReviewRequestedClick={() => { setActiveTab('requests'); setShowReviewRequested(true); }} />
      <div className="flex items-center gap-1 flex-wrap mb-5 bg-white border border-gray-100 rounded-2xl px-2 py-2 shadow-sm">
        {TABS.map(tab => <button key={tab.key} onClick={() => { setActiveTab(tab.key); if (tab.key !== 'requests') setShowReviewRequested(false); }} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium cursor-pointer whitespace-nowrap transition-all relative" style={activeTab === tab.key ? { background: '#b828a0', color: '#fff' } : { color: '#6b7280' }}><i className={tab.icon}></i>{tab.label}{tab.key === 'requests' && pendingCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-white text-xs flex items-center justify-center font-bold leading-none">{pendingCount}</span>}</button>)}
      </div>
      {activeTab === 'requests' && <LeaveRequestsTab requests={requests} onUpdate={setRequests} showToast={showToast} isAdmin={user?.role === 'admin'} reviewRequestedOnly={showReviewRequested} onClearReviewRequested={() => setShowReviewRequested(false)} />}
      {activeTab === 'balances' && <LeaveBalanceTab />}
      {activeTab === 'calendar' && <LeaveCalendarTab requests={requests} />}
      {activeTab === 'policy' && <LeavePolicyTab canEdit={['admin', 'hr'].includes(String(user?.role || '').toLowerCase())} />}
      {activeTab === 'signature' && <HRStampSection />}
    </HRLayout>
  );
}
