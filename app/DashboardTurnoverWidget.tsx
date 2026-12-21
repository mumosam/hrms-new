'use client';
import { useState } from 'react';

const data = {
  monthly: { rate: 1.8, count: 22, prev: 1.5, voluntary: 14, involuntary: 5, retirement: 3 },
  quarterly: { rate: 5.2, count: 64, prev: 6.1, voluntary: 40, involuntary: 15, retirement: 9 },
  annual: { rate: 18.4, count: 230, prev: 21.2, voluntary: 145, involuntary: 54, retirement: 31 },
};

type Period = 'monthly' | 'quarterly' | 'annual';

export default function DashboardTurnoverWidget() {
  const [period, setPeriod] = useState<Period>('monthly');
  const d = data[period];
  const diff = d.rate - d.prev;
  const up = diff > 0;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:-translate-y-1 transition-transform duration-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-500">
            <i className="ri-user-unfollow-line text-white text-sm"></i>
          </div>
          <h3 className="font-semibold text-gray-800 text-sm">Turnover</h3>
        </div>
        <div className="flex gap-0.5 bg-gray-100 rounded-lg p-0.5">
          {(['monthly', 'quarterly', 'annual'] as Period[]).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-all cursor-pointer capitalize ${period === p ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}>
              {p === 'monthly' ? 'Mo' : p === 'quarterly' ? 'Qt' : 'Yr'}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 mb-4">
        <div>
          <p className="text-4xl font-bold text-gray-800">{d.rate}<span className="text-lg">%</span></p>
          <p className="text-xs text-gray-500 mt-0.5">Turnover Rate · {d.count} exits</p>
        </div>
        <div className="ml-auto text-right">
          <span className={`text-sm font-bold px-2 py-1 rounded-full ${up ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'}`}>
            <i className={`${up ? 'ri-arrow-up-line' : 'ri-arrow-down-line'}`}></i> {Math.abs(diff).toFixed(1)}%
          </span>
          <p className="text-xs text-gray-400 mt-1">vs prev {period === 'monthly' ? 'month' : period === 'quarterly' ? 'quarter' : 'year'}</p>
        </div>
      </div>
      <div className="space-y-2">
        {[
          { label: 'Voluntary', count: d.voluntary, color: '#f59e0b', bg: 'bg-amber-100' },
          { label: 'Involuntary', count: d.involuntary, color: '#ef4444', bg: 'bg-red-100' },
          { label: 'Retirement', count: d.retirement, color: '#6366f1', bg: 'bg-indigo-100' },
        ].map(cat => (
          <div key={cat.label} className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }}></div>
            <span className="text-xs text-gray-600 flex-1">{cat.label}</span>
            <div className="flex-1 bg-gray-100 rounded-full h-1.5">
              <div className="h-1.5 rounded-full" style={{ background: cat.color, width: `${(cat.count / d.count) * 100}%` }}></div>
            </div>
            <span className="text-xs font-semibold text-gray-700 w-6 text-right">{cat.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
