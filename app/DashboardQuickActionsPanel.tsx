'use client';
import Link from 'next/link';
import { useAuth } from '../lib/authContext';

const hrActions = [
  { label: 'Add Employee', icon: 'ri-user-add-line', href: '/employees', color: 'bg-purple-500' },
  { label: 'Schedule Training', icon: 'ri-calendar-event-line', href: '/training', color: 'bg-blue-500' },
  { label: 'Post Job Opening', icon: 'ri-briefcase-4-line', href: '/recruitment', color: 'bg-teal-500' },
  { label: 'Process Payroll', icon: 'ri-calculator-line', href: '/payroll', color: 'bg-green-500' },
  { label: 'View Analytics', icon: 'ri-pie-chart-2-line', href: '/analytics', color: 'bg-indigo-500' },
  { label: 'Approve Leave', icon: 'ri-calendar-check-line', href: '/leave', color: 'bg-orange-500' },
];

const employeeActions = [
  { label: 'Submit Leave', icon: 'ri-calendar-check-line', href: '/employee/leave', color: 'bg-orange-500' },
  { label: 'Request Training', icon: 'ri-graduation-cap-line', href: '/employee/training', color: 'bg-blue-500' },
  { label: 'View Performance', icon: 'ri-bar-chart-line', href: '/employee/performance', color: 'bg-teal-500' },
  { label: 'My Profile', icon: 'ri-user-line', href: '/employee/profile', color: 'bg-purple-500' },
];

export default function DashboardQuickActionsPanel() {
  const { user } = useAuth();
  const actions = user?.role === 'employee' ? employeeActions : hrActions;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#b22698' }}>
          <i className="ri-flashlight-line text-white text-sm"></i>
        </div>
        <h3 className="font-semibold text-gray-800 text-sm">Quick Actions</h3>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {actions.map(a => (
          <Link key={a.label} href={a.href}
            className="flex flex-col items-center gap-2 bg-gray-50 hover:bg-pink-50 rounded-xl px-3 py-3 cursor-pointer transition-all group border border-transparent hover:border-pink-100">
            <div className={`w-9 h-9 flex items-center justify-center rounded-xl ${a.color}`}>
              <i className={`${a.icon} text-white text-base`}></i>
            </div>
            <span className="text-xs font-medium text-gray-700 group-hover:text-gray-900 text-center leading-tight">{a.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
