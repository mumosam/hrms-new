'use client';
import Link from 'next/link';

const alerts = [
  { type: 'warning', msg: '3 employees have contracts expiring within 30 days', time: '2h ago', icon: 'ri-file-warning-line', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' },
  { type: 'error', msg: '2 disciplinary cases overdue for committee review', time: '4h ago', icon: 'ri-shield-cross-line', color: 'text-red-600', bg: 'bg-red-50 border-red-200' },
  { type: 'info', msg: 'Payroll processing window opens in 3 days', time: '6h ago', icon: 'ri-money-dollar-circle-line', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  { type: 'success', msg: 'Q1 2026 Performance appraisal cycle completed', time: 'Yesterday', icon: 'ri-checkbox-circle-line', color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
];

export default function DashboardSystemAlerts() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-yellow-500">
            <i className="ri-alert-line text-white text-sm"></i>
          </div>
          <h3 className="font-semibold text-gray-800 text-sm">System Alerts</h3>
        </div>
        <Link href="/analytics" className="text-xs font-medium hover:underline cursor-pointer" style={{ color: '#b22698' }}>View all</Link>
      </div>
      <div className="space-y-2">
        {alerts.map((a, i) => (
          <div key={i} className={`flex items-start gap-3 rounded-xl px-3 py-2.5 border ${a.bg}`}>
            <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
              <i className={`${a.icon} ${a.color} text-base`}></i>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-700 leading-snug">{a.msg}</p>
              <p className="text-xs text-gray-400 mt-0.5">{a.time}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
