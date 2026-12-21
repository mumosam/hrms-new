'use client';
import { useState, useEffect, useCallback } from 'react';
import HRLayout from '../../components/HRLayout';
import Link from 'next/link';
import { useAuth } from '../../lib/authContext';

function LastRefreshed({ time }: { time: Date }) {
  return (
    <span className="text-xs text-gray-400" suppressHydrationWarning={true}>
      Last refreshed: {time.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
    </span>
  );
}

export default function HRDashboard() {
  const { user } = useAuth();
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeInterns: 0,
    pendingLeave: 0,
    upcomingTraining: 0,
    pendingAppraisals: 0,
  });

  const fetchStats = useCallback(async () => {
    try {
      // Get the stored user from localStorage
      const storedUser = localStorage.getItem('auth_user');
      
      if (!storedUser) {
        console.log('No user found in localStorage');
        setStats({
          totalEmployees: 156,
          activeInterns: 12,
          pendingLeave: 5,
          upcomingTraining: 4,
          pendingAppraisals: 7,
        });
        return;
      }

      // Parse the user to get the token or user data
      let userData;
      try {
        userData = JSON.parse(storedUser);
      } catch (e) {
        console.error('Failed to parse user data:', e);
        // Fallback to mock data
        setStats({
          totalEmployees: 156,
          activeInterns: 12,
          pendingLeave: 5,
          upcomingTraining: 4,
          pendingAppraisals: 7,
        });
        return;
      }

      // Send the user data as a Bearer token (encoded as JSON string)
      const response = await fetch('/api/hr/stats', {
        headers: {
          'Authorization': `Bearer ${JSON.stringify(userData)}`,
          'Content-Type': 'application/json',
        },
      });
      
      // If 401, use fallback data
      if (response.status === 401) {
        console.log('Not authenticated for HR stats, using fallback data');
        setStats({
          totalEmployees: 156,
          activeInterns: 12,
          pendingLeave: 5,
          upcomingTraining: 4,
          pendingAppraisals: 7,
        });
        return;
      }
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Stats API error:', response.status, errorText);
        throw new Error('Failed to fetch stats');
      }
      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error('Failed to fetch HR stats', err);
      // Fallback to mock data if API fails
      setStats({
        totalEmployees: 156,
        activeInterns: 12,
        pendingLeave: 5,
        upcomingTraining: 4,
        pendingAppraisals: 7,
      });
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchStats().finally(() => {
      setLastRefresh(new Date());
      setRefreshing(false);
    });
  }, [fetchStats]);

  const modules = [
    { label: 'Employee Records', icon: 'ri-team-line', href: '/hr/employees', desc: 'Manage employee profiles, documents, and records', color: '#b828a0', bg: 'bg-purple-50', stat: stats.totalEmployees, statLabel: 'Active Staff' },
    { label: 'Leave Management', icon: 'ri-calendar-check-line', href: '/hr/leave', desc: 'Approve leave requests, balances, and policies', color: '#2563eb', bg: 'bg-blue-50', stat: stats.pendingLeave, statLabel: 'Pending Requests' },
    { label: 'Training & Development', icon: 'ri-graduation-cap-line', href: '/hr/training', desc: 'Programs, evaluations, IDPs, and skill plans', color: '#059669', bg: 'bg-emerald-50', stat: stats.upcomingTraining, statLabel: 'Upcoming Programs' },
    { label: 'Performance', icon: 'ri-bar-chart-line', href: '/hr/performance', desc: 'Appraisals, PIPs, goals, and performance reports', color: '#7c3aed', bg: 'bg-violet-50', stat: stats.pendingAppraisals, statLabel: 'Pending Appraisals' },
    { label: 'Analytics', icon: 'ri-pie-chart-2-line', href: '/hr/analytics', desc: 'Reports, dashboards, and data insights', color: '#0f766e', bg: 'bg-teal-50', stat: 14, statLabel: 'Reports Available' },
  ];

  const activities = [
    { id: 1, action: 'Elizabeth Mutungi updated employee records for M&E department', time: '10 min ago', icon: 'ri-team-line', color: 'bg-purple-100 text-purple-600' },
    { id: 2, action: 'Samuel Kipchoge submitted annual leave request (5 days)', time: '45 min ago', icon: 'ri-calendar-line', color: 'bg-orange-100 text-orange-600' },
    { id: 3, action: 'New disciplinary case opened — John Mwangi (Attendance)', time: '2 hrs ago', icon: 'ri-scales-3-line', color: 'bg-red-100 text-red-600' },
    { id: 4, action: 'Q1 Performance appraisal cycle marked as complete', time: '3 hrs ago', icon: 'ri-star-line', color: 'bg-yellow-100 text-yellow-600' },
    { id: 5, action: 'Training program "Leadership Essentials" enrollment closed', time: '5 hrs ago', icon: 'ri-graduation-cap-line', color: 'bg-blue-100 text-blue-600' },
    { id: 6, action: 'Payroll for May 2026 processed — 42 employees', time: '6 hrs ago', icon: 'ri-money-dollar-circle-line', color: 'bg-green-100 text-green-600' },
  ];


  return (
    <HRLayout title="HR Command Center" breadcrumb="HR">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">
            HR Overview
            <span className="ml-2 text-sm font-normal text-gray-500 capitalize">· {user?.role}</span>
          </h2>
          <LastRefreshed time={lastRefresh} />
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer transition-all ${refreshing ? 'opacity-60' : ''}`}>
            <i className={`ri-refresh-line text-sm ${refreshing ? 'animate-spin' : ''}`}></i>
            Refresh
          </button>
          <Link href="/hr/analytics"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white cursor-pointer transition-all whitespace-nowrap"
            style={{ background: '#b22698' }}>
            <i className="ri-file-chart-line text-sm"></i>
            View Reports
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <Link href="/hr/employees" className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:-translate-y-1 transition-transform duration-200 cursor-pointer">
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-purple-500">
              <i className="ri-team-line text-white text-base"></i>
            </div>
            <span className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded-full">+3.2%</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{stats.totalEmployees}</p>
          <p className="text-xs text-gray-500 mt-0.5">Total Employees</p>
          <p className="text-xs text-gray-400">{stats.activeInterns} active interns</p>
        </Link>

        <Link href="/hr/leave" className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:-translate-y-1 transition-transform duration-200 cursor-pointer">
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-orange-500">
              <i className="ri-calendar-check-line text-white text-base"></i>
            </div>
            <span className="text-xs text-orange-600 font-semibold bg-orange-50 px-2 py-0.5 rounded-full">Needs Action</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{stats.pendingLeave}</p>
          <p className="text-xs text-gray-500 mt-0.5">Pending Leave Requests</p>
          <p className="text-xs text-gray-400">47 employees on leave today</p>
        </Link>

        <Link href="/hr/training" className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:-translate-y-1 transition-transform duration-200 cursor-pointer">
          <div className="flex items-center justify-between mb-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-blue-500">
              <i className="ri-graduation-cap-line text-white text-base"></i>
            </div>
            <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-full">{stats.upcomingTraining} Upcoming</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">18</p>
          <p className="text-xs text-gray-500 mt-0.5">Training Programs</p>
          <p className="text-xs text-gray-400">72% completion rate</p>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <h3 className="font-semibold text-gray-800 text-sm mb-4 flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: '#b22698' }}>
                <i className="ri-grid-line text-white text-xs"></i>
              </div>
              HR Modules
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {modules.map((m) => (
                <Link key={m.label} href={m.href}
                  className="group rounded-xl border border-gray-100 p-3 hover:shadow-md hover:border-purple-200 transition-all duration-200 cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ background: m.color }}>
                      <i className={`${m.icon} text-sm`}></i>
                    </div>
                    <span className="text-xs font-bold text-gray-800 leading-tight group-hover:text-purple-700 transition-colors">{m.label}</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-snug mb-2">{m.desc}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold" style={{ color: m.color }}>{m.stat}</span>
                    <span className="text-xs text-gray-400">{m.statLabel}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800 text-sm flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-yellow-500">
                <i className="ri-history-line text-white text-xs"></i>
              </div>
              Recent Activity
            </h3>
            <Link href="/hr/analytics" className="text-xs font-medium hover:underline cursor-pointer" style={{ color: '#b22698' }}>View all</Link>
          </div>
          <div className="space-y-3">
            {activities.map((a) => (
              <div key={a.id} className="flex items-start gap-3 hover:-translate-y-0.5 transition-transform duration-200">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${a.color}`}>
                  <i className={`${a.icon} text-xs`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-700 leading-snug">{a.action}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{a.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 text-sm mb-3 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-red-500">
              <i className="ri-alert-line text-white text-xs"></i>
            </div>
            System Alerts
          </h3>
          <div className="space-y-2">
            {[
              { type: 'warning', msg: '3 employees have contracts expiring within 30 days', icon: 'ri-file-warning-line', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' },
              { type: 'success', msg: 'Q1 2026 Performance appraisal cycle completed', icon: 'ri-checkbox-circle-line', color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
            ].map((a, i) => (
              <div key={i} className={`flex items-start gap-2 rounded-lg px-3 py-2 border ${a.bg}`}>
                <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <i className={`${a.icon} ${a.color} text-sm`}></i>
                </div>
                <p className="text-xs text-gray-700 leading-snug">{a.msg}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 text-sm mb-3 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-green-500">
              <i className="ri-check-double-line text-white text-xs"></i>
            </div>
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Add Employee', icon: 'ri-user-add-line', href: '/hr/employees', color: 'bg-purple-500' },
              { label: 'Schedule Training', icon: 'ri-calendar-event-line', href: '/hr/training', color: 'bg-blue-500' },
              { label: 'Approve Leave', icon: 'ri-calendar-check-line', href: '/hr/leave', color: 'bg-orange-500' },
              { label: 'View Reports', icon: 'ri-pie-chart-2-line', href: '/hr/analytics', color: 'bg-indigo-500' },
            ].map((a) => (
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

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-semibold text-gray-800 text-sm mb-3 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-purple-500">
              <i className="ri-bar-chart-grouped-line text-white text-xs"></i>
            </div>
            Department Breakdown
          </h3>
          <div className="space-y-2">
            {[
              { dept: 'M&E', count: 145, target: 150, color: '#b828a0' },
              { dept: 'Operations', count: 312, target: 300, color: '#2563eb' },
              { dept: 'ICT', count: 89, target: 100, color: '#059669' },
              { dept: 'Finance', count: 54, target: 60, color: '#d97706' },
              { dept: 'Procurement', count: 38, target: 40, color: '#7c3aed' },
              { dept: 'HR', count: 210, target: 200, color: '#dc2626' },
            ].map((d) => {
              const pct = Math.round((d.count / d.target) * 100);
              return (
                <div key={d.dept} className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-700 w-24">{d.dept}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: d.color }}></div>
                  </div>
                  <span className="text-xs font-semibold text-gray-600 w-12 text-right">{d.count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </HRLayout>
  );
}
