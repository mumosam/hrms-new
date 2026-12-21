'use client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, FunnelChart, Funnel, LabelList } from 'recharts';

const timeToHireData = [
  { month: 'Jan', days: 32 }, { month: 'Feb', days: 28 }, { month: 'Mar', days: 35 },
  { month: 'Apr', days: 24 }, { month: 'May', days: 30 }, { month: 'Jun', days: 27 },
];

const sourceData = [
  { source: 'LinkedIn', hired: 8, fill: '#0A66C2' },
  { source: 'Internal', hired: 5, fill: '#b828a0' },
  { source: 'Referral', hired: 4, fill: '#22c55e' },
  { source: 'Career Site', hired: 3, fill: '#f59e0b' },
  { source: 'Indeed', hired: 2, fill: '#6366f1' },
  { source: 'Agency', hired: 1, fill: '#ef4444' },
];

const funnelData = [
  { name: 'Total Applications', value: 167, fill: '#b828a0' },
  { name: 'Screened', value: 89, fill: '#9333ea' },
  { name: 'Shortlisted', value: 34, fill: '#6366f1' },
  { name: 'Interviewed', value: 18, fill: '#3b82f6' },
  { name: 'Offer Extended', value: 7, fill: '#0ea5e9' },
  { name: 'Hired', value: 5, fill: '#22c55e' },
];

const diversityData = [
  { name: 'Female', value: 42, fill: '#ec4899' },
  { name: 'Male', value: 58, fill: '#6366f1' },
];

const rejectionReasons = [
  { reason: 'Insufficient Experience', count: 34 },
  { reason: 'Salary Expectations High', count: 22 },
  { reason: 'Skills Mismatch', count: 19 },
  { reason: 'Failed Technical Test', count: 15 },
  { reason: 'Culture Fit Concern', count: 11 },
  { reason: 'Withdrew Application', count: 9 },
  { reason: 'Accepted Counter Offer', count: 6 },
];

const deptCostData = [
  { dept: 'ICT', cost: 450000 },
  { dept: 'Finance', cost: 380000 },
  { dept: 'Operations', cost: 210000 },
  { dept: 'HR', cost: 180000 },
  { dept: 'Legal', cost: 150000 },
];

export default function RecruitmentReportsTab() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Avg. Time to Hire', value: '29 days', sub: '-3 days vs last quarter', icon: 'ri-timer-line', color: 'text-blue-600 bg-blue-50' },
          { label: 'Offer Acceptance Rate', value: '71%', sub: '5 of 7 offers accepted', icon: 'ri-checkbox-circle-line', color: 'text-green-600 bg-green-50' },
          { label: 'Cost Per Hire', value: 'KES 246K', sub: 'avg across all depts', icon: 'ri-money-dollar-circle-line', color: 'text-purple-600 bg-purple-50' },
          { label: 'Total Hires (Q1 2026)', value: '5', sub: '3 open positions remaining', icon: 'ri-user-add-line', color: 'text-pink-600 bg-pink-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${stat.color}`}>
              <i className={`${stat.icon} text-base`}></i>
            </div>
            <div className="text-2xl font-bold text-gray-800">{stat.value}</div>
            <div className="text-xs font-medium text-gray-600">{stat.label}</div>
            <div className="text-xs text-gray-400 mt-0.5">{stat.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Candidate Pipeline Funnel</h3>
          <div className="space-y-2">
            {funnelData.map((item, i) => {
              const pct = Math.round((item.value / funnelData[0].value) * 100);
              return (
                <div key={item.name}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-600">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-gray-800">{item.value}</span>
                      <span className="text-xs text-gray-400">{pct}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-5 overflow-hidden">
                    <div className="h-5 rounded-full transition-all" style={{ width: `${pct}%`, background: item.fill }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Hires by Source</h3>
          <div className="space-y-2">
            {sourceData.map(s => (
              <div key={s.source} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: s.fill }}></div>
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-24">{s.source}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ width: `${(s.hired / 8) * 100}%`, background: s.fill }}></div>
                  </div>
                  <span className="text-sm font-semibold text-gray-700 w-4">{s.hired}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Average Time to Hire (Days)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={timeToHireData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line type="monotone" dataKey="days" stroke="#b828a0" strokeWidth={2} dot={{ fill: '#b828a0', r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Top Rejection Reasons</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={rejectionReasons} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="reason" tick={{ fontSize: 10 }} width={130} />
              <Tooltip />
              <Bar dataKey="count" fill="#b828a0" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Cost Per Hire by Department (KES)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={deptCostData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="dept" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(v: number) => `KES ${v.toLocaleString()}`} />
              <Bar dataKey="cost" fill="#7c3aed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Diversity Hiring Metrics (Gender)</h3>
          <div className="flex items-center gap-8">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={diversityData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value">
                  {diversityData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-4">
              {diversityData.map(d => (
                <div key={d.name}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-600">{d.name}</span>
                    <span className="text-sm font-bold" style={{ color: d.fill }}>{d.value}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ width: `${d.value}%`, background: d.fill }}></div>
                  </div>
                </div>
              ))}
              <div className="bg-amber-50 border border-amber-100 rounded-lg p-2 mt-2">
                <p className="text-xs text-amber-700">Target: 50% gender parity by end of 2026</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">Recruitment Activity Report</h3>
          <div className="flex gap-2">
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 cursor-pointer whitespace-nowrap">
              <div className="w-4 h-4 flex items-center justify-center"><i className="ri-file-excel-line text-sm"></i></div>
              Export Excel
            </button>
            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 cursor-pointer whitespace-nowrap">
              <div className="w-4 h-4 flex items-center justify-center"><i className="ri-file-pdf-line text-sm"></i></div>
              Export PDF
            </button>
          </div>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-2 text-gray-600 font-semibold">Position</th>
              <th className="text-left px-4 py-2 text-gray-600 font-semibold">Dept</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Applications</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Screened</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Interviewed</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Hired</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Avg Days</th>
              <th className="text-center px-4 py-2 text-gray-600 font-semibold">Cost (KES)</th>
            </tr>
          </thead>
          <tbody>
            {[
              { pos: 'Senior Software Engineer', dept: 'ICT', apps: 47, screened: 28, interviewed: 5, hired: 0, days: 32, cost: 450000 },
              { pos: 'Finance Manager', dept: 'Finance', apps: 31, screened: 18, interviewed: 6, hired: 1, days: 26, cost: 380000 },
              { pos: 'IT Support Technician', dept: 'ICT', apps: 89, screened: 43, interviewed: 12, hired: 2, days: 21, cost: 180000 },
            ].map((row, i) => (
              <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-800">{row.pos}</td>
                <td className="px-4 py-3 text-gray-500">{row.dept}</td>
                <td className="px-4 py-3 text-center text-gray-700">{row.apps}</td>
                <td className="px-4 py-3 text-center text-gray-700">{row.screened}</td>
                <td className="px-4 py-3 text-center text-gray-700">{row.interviewed}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`font-semibold ${row.hired > 0 ? 'text-green-600' : 'text-gray-400'}`}>{row.hired}</span>
                </td>
                <td className="px-4 py-3 text-center text-gray-700">{row.days}</td>
                <td className="px-4 py-3 text-center text-gray-700">{row.cost.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
