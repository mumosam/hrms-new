'use client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Cell } from 'recharts';

const ratingDistributionData = [
  { label: '5 — Outstanding', count: 1, pct: 12 },
  { label: '4 — Exceeds Expectations', count: 3, pct: 38 },
  { label: '3 — Meets Expectations', count: 2, pct: 25 },
  { label: '2 — Meets Some Expectations', count: 1, pct: 12 },
  { label: '1 — Needs Improvement', count: 1, pct: 12 },
];

const deptScores = [
  { dept: 'M&E', score: 4.2 },
  { dept: 'ICT', score: 3.1 },
  { dept: 'Finance', score: 3.5 },
  { dept: 'Operations', score: 3.2 },
  { dept: 'Comms', score: 3.8 },
];

const completionData = [
  { dept: 'M&E', submitted: 2, total: 2 },
  { dept: 'ICT', submitted: 1, total: 3 },
  { dept: 'Finance', submitted: 1, total: 1 },
  { dept: 'Operations', submitted: 3, total: 3 },
  { dept: 'Comms', submitted: 1, total: 2 },
];

const trendData = [
  { period: 'Q3 2025', avg: 3.2 },
  { period: 'Q4 2025', avg: 3.5 },
  { period: 'Annual 2025', avg: 3.8 },
  { period: 'Q1 2026', avg: 3.6 },
];

const COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#f97316', '#ef4444'];

function downloadExcel(filename: string, data: any[]) {
  const headers = Object.keys(data[0] || {});
  const rows = [headers, ...data.map(row => headers.map(h => row[h] ?? ''))];
  const csv = rows.map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPdf(title: string, content: string) {
  const UWEZO_LOGO = 'https://storage.readdy-site.link/project_files/8353c6c3-4df0-48e3-b13e-2f6c24e6f89d/6d094512-dcbf-4464-ad6a-2cd0e9a78386_uwezo-fund-logo.png?v=507c066dfae2633b1a8385356d2c557b';
  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>${title}</title>
<style>
body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
.header { text-align: center; border-bottom: 3px solid #b22698; padding-bottom: 20px; margin-bottom: 30px; }
.header img { height: 85px; margin-bottom: 10px; }
.header h1 { color: #b22698; margin: 0; font-size: 22px; letter-spacing: 2px; }
.header p { color: #666; margin: 5px 0 0; font-size: 12px; }
table { width: 100%; border-collapse: collapse; margin-top: 20px; }
th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
th { background: #b22698; color: white; }
tr:nth-child(even) { background: #f9f9f9; }
.footer { margin-top: 40px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 20px; }
</style>
</head>
<body>
<div class="header">
<img src="${UWEZO_LOGO}" alt="Uwezo Fund Logo" />
<h1>UWEZO FUND OVERSIGHT BOARD</h1>
<p>${title}</p>
<p>Generated on ${new Date().toLocaleDateString('en-GB')}</p>
</div>
${content}
<div class="footer">
<p>Uwezo Fund HR Management System v2.0</p>
<p>www.uwezo.go.ke | hr@uwezo.go.ke</p>
</div>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title.replace(/\s+/g, '-')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PerformanceReportsTab() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Overall Completion', value: '72%', sub: '8 of 11 appraisals done', icon: 'ri-pie-chart-line', color: 'text-purple-600 bg-purple-50' },
          { label: 'Avg Rating (Q1 2026)', value: '3.6/5', sub: 'Meets Expectations', icon: 'ri-bar-chart-line', color: 'text-green-600 bg-green-50' },
          { label: 'PIPs Active', value: '1', sub: 'Samuel Kipchoge', icon: 'ri-alarm-warning-line', color: 'text-red-600 bg-red-50' },
          { label: 'Pending HOD Review', value: '2', sub: 'Awaiting approval', icon: 'ri-user-star-line', color: 'text-blue-600 bg-blue-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-2 ${stat.color}`}><i className={`${stat.icon} text-base`}></i></div>
            <div className="text-2xl font-bold text-gray-800">{stat.value}</div>
            <div className="text-xs font-medium text-gray-600">{stat.label}</div>
            <div className="text-xs text-gray-400 mt-0.5">{stat.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Rating Distribution (Q1 2026)</h3>
          <div className="space-y-3">
            {ratingDistributionData.map((item, i) => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-600">{item.label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-gray-700">{item.count}</span>
                    <span className="text-xs text-gray-400">({item.pct}%)</span>
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="h-2 rounded-full" style={{ width: `${item.pct}%`, background: COLORS[i] }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Average Rating Trend (1–5 Scale)</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="avg" stroke="#b828a0" strokeWidth={2.5} dot={{ fill: '#b828a0', r: 5 }} name="Avg Rating" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Department Average Ratings</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={deptScores}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="dept" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="score" radius={[4, 4, 0, 0]} name="Avg Rating">
                {deptScores.map((entry, i) => (
                  <Cell key={i} fill={entry.score >= 4 ? '#22c55e' : entry.score >= 3 ? '#b828a0' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Appraisal Completion by Department</h3>
          <div className="space-y-3">
            {completionData.map(item => {
              const pct = item.total > 0 ? Math.round((item.submitted / item.total) * 100) : 0;
              return (
                <div key={item.dept}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-600">{item.dept}</span>
                    <span className="text-sm font-semibold text-gray-700">{item.submitted}/{item.total} <span className="text-xs text-gray-400">({pct}%)</span></span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5">
                    <div className="h-2.5 rounded-full" style={{ width: `${pct}%`, background: pct === 100 ? '#22c55e' : pct >= 50 ? '#b828a0' : '#ef4444' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-700">Export Reports</h3>
            <p className="text-xs text-gray-400 mt-0.5">Download appraisal summaries and analytics</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Appraisal Summary Report', desc: 'All employees, ratings, and statuses', icon: 'ri-file-list-3-line', data: [
              { 'Employee ID': 'UF001', 'Name': 'Jane Mwangi', 'Department': 'M&E', 'Period': 'Q1 2026', 'Status': 'Completed', 'Rating': '4.2', 'Grade': 'B+' },
              { 'Employee ID': 'UF002', 'Name': 'Peter Otieno', 'Department': 'ICT', 'Period': 'Q1 2026', 'Status': 'Pending HOD Approval', 'Rating': '3.1', 'Grade': 'C' },
              { 'Employee ID': 'UF003', 'Name': 'Mary Kamau', 'Department': 'Comms', 'Period': 'Q1 2026', 'Status': 'Completed', 'Rating': '3.8', 'Grade': 'B' },
              { 'Employee ID': 'UF005', 'Name': 'Grace Wanjiku', 'Department': 'Procurement', 'Period': 'Q1 2026', 'Status': 'Completed', 'Rating': '3.5', 'Grade': 'B-' },
              { 'Employee ID': 'UF006', 'Name': 'Samuel Kipchoge', 'Department': 'Transport', 'Period': 'Q1 2026', 'Status': 'Active PIP', 'Rating': '2.1', 'Grade': 'D' },
              { 'Employee ID': 'UF007', 'Name': 'Fatuma Hassan', 'Department': 'M&E', 'Period': 'Q1 2026', 'Status': 'Submitted', 'Rating': '—', 'Grade': '—' },
              { 'Employee ID': 'UF009', 'Name': 'Alice Odhiambo', 'Department': 'ICT', 'Period': 'Q1 2026', 'Status': 'Pending Self-Assessment', 'Rating': '—', 'Grade': '—' },
            ]},
            { label: 'PIP Status Report', desc: 'Active and completed PIPs', icon: 'ri-alarm-warning-line', data: [
              { 'PIP ID': 'PIP001', 'Employee': 'Samuel Kipchoge', 'Department': 'Transport', 'Status': 'Active', 'Start Date': '2026-02-01', 'Duration': '90 days', 'Progress': '35%', 'Supervisor': 'Mary Ndungu' },
              { 'PIP ID': 'PIP002', 'Employee': 'David Wangui', 'Department': 'Transport', 'Status': 'Completed', 'Start Date': '2025-09-01', 'Duration': '60 days', 'Progress': '100%', 'Supervisor': 'Mary Ndungu' },
            ]},
            { label: 'Department Performance', desc: 'Avg ratings by department', icon: 'ri-building-line', data: [
              { 'Department': 'M&E', 'Avg Rating': '4.2', 'Employees': '3', 'Completed': '2', 'Pending': '1' },
              { 'Department': 'ICT', 'Avg Rating': '3.1', 'Employees': '3', 'Completed': '0', 'Pending': '3' },
              { 'Department': 'Procurement', 'Avg Rating': '3.5', 'Employees': '2', 'Completed': '1', 'Pending': '1' },
              { 'Department': 'Transport', 'Avg Rating': '2.1', 'Employees': '2', 'Completed': '0', 'Pending': '1' },
              { 'Department': 'Comms', 'Avg Rating': '3.8', 'Employees': '2', 'Completed': '1', 'Pending': '1' },
            ]},
          ].map(r => (
            <div key={r.label} className="border border-gray-100 rounded-xl p-4">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: '#fdf2fb' }}>
                <i className={`${r.icon} text-base`} style={{ color: '#b828a0' }}></i>
              </div>
              <p className="text-sm font-semibold text-gray-800 mb-0.5">{r.label}</p>
              <p className="text-xs text-gray-400 mb-3">{r.desc}</p>
              <div className="flex gap-2">
                <button onClick={() => downloadExcel(`${r.label.replace(/\s+/g, '-')}.csv`, r.data)}
                  className="flex-1 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 cursor-pointer whitespace-nowrap">Excel</button>
                <button onClick={() => {
                  const tableRows = r.data.map((row: any) => `<tr>${Object.values(row).map(v => `<td>${v}</td>`).join('')}</tr>`).join('');
                  const headers = Object.keys(r.data[0] || {}).map(h => `<th>${h}</th>`).join('');
                  downloadPdf(r.label, `<table><thead><tr>${headers}</tr></thead><tbody>${tableRows}</tbody></table>`);
                }}
                  className="flex-1 py-1.5 rounded-lg text-xs text-white cursor-pointer whitespace-nowrap" style={{ background: '#b828a0' }}>PDF</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
