'use client';
import { useEffect, useState } from 'react';
import HODLayout from '../../../components/HODLayout';
import { useAuth } from '../../../lib/authContext';
import EmployeeTrainingDashboard from '../../../components/EmployeeTrainingDashboard';

export default function HODTrainingPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'my' | 'department'>('department');

  useEffect(() => {
    if (!user?.dept) return;
    fetch(`/api/training/requests?dept=${encodeURIComponent(user.dept)}`).then(r => r.ok ? r.json() : []).then(setRequests).catch(() => setRequests([])).finally(() => setLoading(false));
  }, [user?.dept]);

  return <HODLayout title="Training & Development"><div className="mx-auto max-w-6xl space-y-5">
    <header><h1 className="text-2xl font-bold text-gray-900">Training & Development</h1><p className="mt-1 text-sm text-gray-500">Manage training needs for your department and view your own training.</p></header>

    <div className="flex gap-2 flex-wrap mb-4">
      <button key="my" onClick={() => setActiveTab('my')}
        className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all ${activeTab === 'my' ? 'bg-[#b22698] text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
        My Training
      </button>
      <button key="department" onClick={() => setActiveTab('department')}
        className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-all ${activeTab === 'department' ? 'bg-[#b22698] text-white shadow-sm' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
        Department Training needs
      </button>
    </div>

    {activeTab === 'my' && (
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <EmployeeTrainingDashboard />
      </section>
    )}

    {activeTab === 'department' && (
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="border-b px-5 py-4"><h2 className="font-semibold text-gray-900">Department training needs</h2><p className="mt-1 text-xs text-gray-500">Requests are submitted to HR for review.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr>{['Employee', 'Course / topic', 'Source', 'Priority', 'Target year', 'Status'].map(x => <th key={x} className="px-5 py-3 font-medium">{x}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">Loading department training needs…</td></tr> : requests.length ? requests.map(r => <tr key={r.id} className="border-t"><td className="px-5 py-4">{r.employee?.fullName || r.employeeEmail || 'Employee'}</td><td className="px-5 py-4 font-medium">{r.courseRequested}</td><td className="px-5 py-4">{r.source || '—'}</td><td className="px-5 py-4">{r.priority || 'Medium'}</td><td className="px-5 py-4">{r.targetYear || '—'}</td><td className="px-5 py-4">{r.status === 'Submitted' ? 'Pending HR review' : r.status}</td></tr>) : <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">No department training needs have been raised.</td></tr>}</tbody></table></div></section>
    )}
  </div></HODLayout>;
}
