'use client';
import Link from 'next/link';

const categories = [
  { label: 'Permanent', count: 742, color: '#b22698', bg: 'bg-purple-100' },
  { label: 'Contract', count: 298, color: '#0ea5e9', bg: 'bg-sky-100' },
  { label: 'Temporary', count: 156, color: '#f59e0b', bg: 'bg-amber-100' },
  { label: 'Intern', count: 52, color: '#10b981', bg: 'bg-emerald-100' },
];

const total = 1248;

export default function DashboardHeadcount() {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:-translate-y-1 transition-transform duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#b22698' }}>
            <i className="ri-team-line text-white text-sm"></i>
          </div>
          <h3 className="font-semibold text-gray-800 text-sm">Headcount</h3>
        </div>
        <Link href="/employees" className="text-xs font-medium hover:underline cursor-pointer" style={{ color: '#b22698' }}>View all</Link>
      </div>
      <div className="flex items-end gap-3 mb-4">
        <span className="text-4xl font-bold text-gray-800">{total.toLocaleString()}</span>
        <div className="mb-1">
          <span className="text-xs font-semibold bg-green-100 text-green-700 px-2 py-0.5 rounded-full"><i className="ri-arrow-up-line"></i> 3.2%</span>
          <p className="text-xs text-gray-400 mt-0.5">Total Active Employees</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {categories.map(c => (
          <div key={c.label} className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2 hover:bg-gray-100 transition-colors cursor-pointer">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.color }}></div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500 leading-tight">{c.label}</p>
              <p className="text-sm font-bold text-gray-800">{c.count}</p>
            </div>
            <div className="ml-auto text-xs text-gray-400">{Math.round((c.count / total) * 100)}%</div>
          </div>
        ))}
      </div>
    </div>
  );
}
