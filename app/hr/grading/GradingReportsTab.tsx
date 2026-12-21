'use client';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

const headcountByCategory = [
  { name: 'Permanent', value: 842, color: '#059669' },
  { name: 'Contract', value: 231, color: '#2563eb' },
  { name: 'Temporary', value: 98, color: '#d97706' },
  { name: 'Intern', value: 54, color: '#7c3aed' },
  { name: 'Consultant', value: 23, color: '#b828a0' },
];

const headcountByGrade = [
  { grade: 'G1', count: 54 },
  { grade: 'G2', count: 98 },
  { grade: 'G3', count: 183 },
  { grade: 'G4', count: 221 },
  { grade: 'G5', count: 196 },
  { grade: 'G6', count: 142 },
  { grade: 'G7', count: 118 },
  { grade: 'G8', count: 76 },
  { grade: 'G9', count: 45 },
  { grade: 'G10', count: 28 },
  { grade: 'G11', count: 14 },
  { grade: 'G12', count: 6 },
];

const salaryAnalysis = [
  { grade: 'G3', min: 45000, mid: 55000, max: 65000, actual: 52400 },
  { grade: 'G4', min: 60000, mid: 72000, max: 85000, actual: 70800 },
  { grade: 'G5', min: 80000, mid: 95000, max: 110000, actual: 93200 },
  { grade: 'G6', min: 100000, mid: 120000, max: 140000, actual: 117500 },
  { grade: 'G7', min: 130000, mid: 155000, max: 180000, actual: 148900 },
  { grade: 'G8', min: 170000, mid: 200000, max: 240000, actual: 195400 },
];

const promotionEligible = [
  { name: 'Alice Wambui', dept: 'Finance', currentGrade: 5, yearsInGrade: 4, trainingHours: 98, rating: 4.1, eligible: true },
  { name: 'Brian Ochieng', dept: 'Operations', currentGrade: 4, yearsInGrade: 3, trainingHours: 82, rating: 3.8, eligible: true },
  { name: 'Carol Njeri', dept: 'HR', currentGrade: 6, yearsInGrade: 5, trainingHours: 124, rating: 4.3, eligible: true },
  { name: 'David Kimani', dept: 'IT', currentGrade: 3, yearsInGrade: 2, trainingHours: 61, rating: 3.5, eligible: true },
  { name: 'Esther Mumbi', dept: 'Legal', currentGrade: 7, yearsInGrade: 7, trainingHours: 155, rating: 4.6, eligible: true },
  { name: 'Frank Ngugi', dept: 'Finance', currentGrade: 5, yearsInGrade: 4, trainingHours: 103, rating: 4.0, eligible: true },
];

const COLORS = ['#059669', '#2563eb', '#d97706', '#7c3aed', '#b828a0'];

export default function GradingReportsTab() {
  const [reportView, setReportView] = useState<'category' | 'grade' | 'salary' | 'promotion'>('category');

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-gray-800">Grading & Category Reports</h3>
          <p className="text-xs text-gray-500 mt-0.5">Headcount analytics, salary benchmarking & promotion eligibility</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer whitespace-nowrap">
          <div className="w-4 h-4 flex items-center justify-center"><i className="ri-download-2-line text-gray-500"></i></div>
          Export to Excel
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Total Headcount', value: '1,248', icon: 'ri-team-line', sub: 'All categories' },
          { label: 'Permanent Staff', value: '842', icon: 'ri-user-star-line', sub: '67.5% of total' },
          { label: 'Promotion Eligible', value: '6', icon: 'ri-arrow-up-circle-line', sub: 'This quarter' },
          { label: 'Payroll Flag', value: '3', icon: 'ri-alert-line', sub: 'Awaiting recalc' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:-translate-y-0.5 transition-transform">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm" style={{ background: '#b828a0' }}>
                <i className={s.icon}></i>
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            <p className="text-xs font-medium mt-0.5" style={{ color: '#b828a0' }}>{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2 mb-5">
        {[
          { k: 'category', l: 'By Category' },
          { k: 'grade', l: 'By Grade' },
          { k: 'salary', l: 'Salary Analysis' },
          { k: 'promotion', l: 'Promotion Eligible' },
        ].map(t => (
          <button key={t.k} onClick={() => setReportView(t.k as any)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap border transition-all ${reportView === t.k ? 'text-white border-transparent' : 'bg-white text-gray-600 border-gray-200 hover:border-pink-300'}`}
            style={reportView === t.k ? { background: '#b828a0' } : {}}>
            {t.l}
          </button>
        ))}
      </div>

      {reportView === 'category' && (
        <div className="grid grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h4 className="text-sm font-bold text-gray-800 mb-4">Headcount by Category</h4>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={headcountByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={50}>
                  {headcountByCategory.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(v) => [`${v} employees`, '']} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h4 className="text-sm font-bold text-gray-800 mb-4">Category Breakdown</h4>
            <div className="space-y-3">
              {headcountByCategory.map(c => (
                <div key={c.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-700">{c.name}</span>
                    <span className="text-xs font-bold text-gray-800">{c.value} ({((c.value/1248)*100).toFixed(1)}%)</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(c.value/1248)*100}%`, background: c.color }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {reportView === 'grade' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h4 className="text-sm font-bold text-gray-800 mb-4">Headcount Distribution by Grade</h4>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={headcountByGrade} barSize={28}>
              <XAxis dataKey="grade" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => [`${v} employees`, 'Headcount']} />
              <Bar dataKey="count" fill="#b828a0" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {reportView === 'salary' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h4 className="text-sm font-bold text-gray-800 mb-1">Salary Analysis by Grade (KSh)</h4>
          <p className="text-xs text-gray-500 mb-4">Min / Midpoint / Max bands vs actual average salary</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={salaryAnalysis} barGap={2} barSize={14}>
              <XAxis dataKey="grade" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => [`KSh ${v.toLocaleString()}`, '']} />
              <Legend iconSize={10} wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="min" name="Minimum" fill="#d1fae5" radius={[2, 2, 0, 0]} />
              <Bar dataKey="actual" name="Actual Avg" fill="#b828a0" radius={[2, 2, 0, 0]} />
              <Bar dataKey="mid" name="Midpoint" fill="#93c5fd" radius={[2, 2, 0, 0]} />
              <Bar dataKey="max" name="Maximum" fill="#fde68a" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {reportView === 'promotion' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100" style={{ background: '#fdf0fb' }}>
            <p className="text-xs font-semibold text-gray-700">Employees Approaching Promotion Eligibility (This Quarter)</p>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                {['Employee', 'Department', 'Current Grade', 'Years in Grade', 'Training Hrs', 'Perf. Rating', 'Status'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-600 px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {promotionEligible.map((emp, i) => (
                <tr key={i} className="border-b border-gray-50 hover:bg-pink-50/20 transition-colors">
                  <td className="px-4 py-3 text-sm font-semibold text-gray-800">{emp.name}</td>
                  <td className="px-4 py-3"><span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">{emp.dept}</span></td>
                  <td className="px-4 py-3"><div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ background: '#b828a0' }}>G{emp.currentGrade}</div></td>
                  <td className="px-4 py-3 text-sm text-gray-600">{emp.yearsInGrade} yrs</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{emp.trainingHours} hrs</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-bold text-gray-800">{emp.rating}</span>
                      <div className="w-4 h-4 flex items-center justify-center"><i className="ri-star-fill text-yellow-400 text-xs"></i></div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs px-2.5 py-1.5 rounded-full font-semibold bg-green-100 text-green-700">Eligible</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
