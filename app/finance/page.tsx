'use client';
import FinanceLayout from '../../components/FinanceLayout';
import { useAuth } from '../../lib/authContext';
import { useTrainingStore } from '../../lib/trainingStore';
import Link from 'next/link';
import { useState } from 'react';
import AnimatedCard, { AnimatedStatCard } from '../../components/AnimatedCard';

const DEPT_BUDGETS = [
  { dept: 'ICT', allocated: 2500000, used: 1876000, pending: 3 },
  { dept: 'Monitoring & Evaluation', allocated: 1800000, used: 1420000, pending: 2 },
  { dept: 'Procurement', allocated: 1200000, used: 890000, pending: 1 },
  { dept: 'Transport', allocated: 900000, used: 620000, pending: 2 },
  { dept: 'Corporate Communication', allocated: 750000, used: 480000, pending: 1 },
];

const RECENT_FINANCIAL_REQUESTS = [
  { id: 'FR001', dept: 'ICT', category: 'Software Licenses', amount: 450000, status: 'Pending', submittedBy: 'Gedion Njoroge', date: '2026-04-10' },
  { id: 'FR002', dept: 'Monitoring & Evaluation', category: 'Field Equipment', amount: 280000, status: 'Approved', submittedBy: 'Evans Oyaro', date: '2026-04-08' },
  { id: 'FR003', dept: 'Procurement', category: 'Office Supplies', amount: 95000, status: 'Approved', submittedBy: 'Laban Mwangi', date: '2026-04-05' },
  { id: 'FR004', dept: 'Transport', category: 'Vehicle Maintenance', amount: 115000, status: 'Pending', submittedBy: 'Margaret Murithi', date: '2026-04-12' },
];

export default function FinanceDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const { trainingReqs } = useTrainingStore();

  if (!user) return null;

  const pendingBudgets = DEPT_BUDGETS.reduce((s, d) => s + d.pending, 0);
  const totalBudget = DEPT_BUDGETS.reduce((s, d) => s + d.allocated, 0);
  const totalUsed = DEPT_BUDGETS.reduce((s, d) => s + d.used, 0);
  const pendingTraining = trainingReqs.filter(r => r.currentStage === 'Finance').length;
  const approvedTraining = trainingReqs.filter(r => r.currentStage === 'Complete').length;
  const totalTrainingCost = trainingReqs.filter(r => r.currentStage === 'Complete').reduce((s, r) => s + r.estimatedCost, 0);

  return (
    <FinanceLayout title="Finance Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Welcome, {user.name}</h2>
          <p className="text-gray-500 text-sm mt-1">Finance Officer — Manage department budgets and approve training expenditures</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Budget Proposals Pending', value: pendingBudgets, icon: 'ri-money-dollar-circle-line', color: '#d97706', bg: '#fef3c7', link: '/finance/budgets' },
            { label: 'Training Budgets Pending', value: pendingTraining, icon: 'ri-graduation-cap-line', color: '#7c3aed', bg: '#ede9fe', link: '/finance/training' },
            { label: 'Training Approved (Year)', value: approvedTraining, icon: 'ri-checkbox-circle-line', color: '#16a34a', bg: '#dcfce7', link: '/finance/training' },
            { label: 'Budget Utilization', value: `${Math.round((totalUsed / totalBudget) * 100)}%`, icon: 'ri-pie-chart-line', color: '#2563eb', bg: '#dbeafe', link: '/finance/reports' },
          ].map((stat, i) => (
            <Link key={stat.label} href={stat.link}>
              <AnimatedStatCard delay={i * 0.1}>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: stat.bg }}>
                    <i className={`${stat.icon} text-lg`} style={{ color: stat.color }}></i>
                  </div>
                  <i className="ri-arrow-right-line text-gray-300"></i>
                </div>
                <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
              </AnimatedStatCard>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AnimatedCard delay={0.15}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800">Department Budget Utilization</h3>
                <p className="text-xs text-gray-400 mt-0.5">Budget vs actual spending per department</p>
              </div>
              <Link href="/finance/reports">
                <span className="text-xs font-semibold cursor-pointer" style={{ color: '#b828a0' }}>Reports →</span>
              </Link>
            </div>
            <div className="p-5 space-y-4">
              {DEPT_BUDGETS.map(d => {
                const pct = Math.round((d.used / d.allocated) * 100);
                const isHigh = pct > 85;
                return (
                  <div key={d.dept}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{d.dept}</span>
                      <span className={`text-xs font-bold ${isHigh ? 'text-red-600' : 'text-gray-600'}`}>{pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: isHigh ? '#dc2626' : '#b828a0' }}></div>
                    </div>
                    <div className="flex justify-between mt-0.5">
                      <span className="text-xs text-gray-400">KES {(d.used / 1000000).toFixed(1)}M used</span>
                      <span className="text-xs text-gray-400">KES {(d.allocated / 1000000).toFixed(1)}M total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </AnimatedCard>

          <AnimatedCard delay={0.2}>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800">Training Budgets Pending Approval</h3>
                <p className="text-xs text-gray-400 mt-0.5">Awaiting your final approval to commence</p>
              </div>
              <Link href="/finance/training">
                <span className="text-xs font-semibold cursor-pointer" style={{ color: '#b828a0' }}>View all →</span>
              </Link>
            </div>
            {trainingReqs.filter(r => r.currentStage === 'Finance').length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                <i className="ri-checkbox-circle-line text-4xl text-green-400 block mb-2"></i>
                No training budgets pending approval
              </div>
            ) : (
              <div className="divide-y divide-gray-50">
                {trainingReqs.filter(r => r.currentStage === 'Finance').slice(0, 5).map(r => (
                  <div key={r.id} className="px-5 py-3 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: '#b828a0' }}>
                      {r.employeeName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 text-sm truncate">{r.courseRequested}</p>
                      <p className="text-xs text-gray-400">{r.employeeName} · {r.dept}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-gray-800">KES {r.estimatedCost.toLocaleString()}</p>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold">Pending Finance</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AnimatedCard>
        </div>

        <AnimatedCard delay={0.25}>
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-800">Recent Financial Requests</h3>
              <p className="text-xs text-gray-400 mt-0.5">Department budget proposals requiring action</p>
            </div>
            <Link href="/finance/budgets">
              <span className="text-xs font-semibold cursor-pointer" style={{ color: '#b828a0' }}>View all →</span>
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">ID</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Department</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Category</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Amount (KES)</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Submitted By</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_FINANCIAL_REQUESTS.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="px-5 py-3 font-mono text-xs text-gray-500">{r.id}</td>
                    <td className="px-4 py-3 font-medium text-gray-700">{r.dept}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.category}</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-800">{r.amount.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.submittedBy}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${r.status === 'Approved' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AnimatedCard>

        <div className="bg-pink-50 border border-pink-200 rounded-2xl px-5 py-4">
          <div className="flex items-start gap-3">
            <i className="ri-information-line text-pink-600 text-lg mt-0.5"></i>
            <div>
              <p className="font-semibold text-pink-800 text-sm">Finance Officer Role</p>
              <p className="text-xs text-pink-700 mt-1">You are the final approver for all training budgets and department financial proposals. Training requests must pass through HR → CEO → HOS before reaching you. Your approval authorizes the training to commence.</p>
            </div>
          </div>
        </div>
      </div>
    </FinanceLayout>
  );
}
