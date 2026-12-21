'use client';
import Link from 'next/link';

const upcoming = [
  { title: 'Financial Compliance 2026', date: 'Apr 16', enrolled: 24 },
  { title: 'ICT Security Awareness', date: 'Apr 18', enrolled: 38 },
  { title: 'Leadership Excellence', date: 'Apr 20', enrolled: 15 },
];

const overdue = [
  { name: 'John Mutua', course: 'Fire Safety', daysOverdue: 12 },
  { name: 'Fatuma Hassan', course: 'Data Protection', daysOverdue: 5 },
];

export default function DashboardTrainingWidget() {
  const completionRate = 72;
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:-translate-y-1 transition-transform duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-blue-500">
            <i className="ri-graduation-cap-line text-white text-sm"></i>
          </div>
          <h3 className="font-semibold text-gray-800 text-sm">Training Overview</h3>
        </div>
        <Link href="/training" className="text-xs font-medium hover:underline cursor-pointer" style={{ color: '#b22698' }}>View all</Link>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="relative w-20 h-20 flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f3f4f6" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#b22698" strokeWidth="3"
              strokeDasharray={`${completionRate} ${100 - completionRate}`} strokeLinecap="round" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-gray-800">{completionRate}%</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="flex justify-between text-xs text-gray-600"><span>Total Programs</span><span className="font-semibold">18</span></div>
          <div className="flex justify-between text-xs text-gray-600"><span>Enrolled Staff</span><span className="font-semibold">142</span></div>
          <div className="flex justify-between text-xs text-gray-600"><span>Completed</span><span className="font-semibold text-green-600">102</span></div>
          <div className="flex justify-between text-xs text-gray-600"><span>Overdue</span><span className="font-semibold text-red-500">{overdue.length}</span></div>
        </div>
      </div>
      <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Upcoming (7 days)</p>
      <div className="space-y-1.5">
        {upcoming.map((u, i) => (
          <div key={i} className="flex items-center justify-between bg-blue-50 rounded-xl px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-gray-800 truncate max-w-[160px]">{u.title}</p>
              <p className="text-xs text-gray-400">{u.enrolled} enrolled</p>
            </div>
            <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full whitespace-nowrap">{u.date}</span>
          </div>
        ))}
      </div>
      {overdue.length > 0 && (
        <div className="mt-3 bg-red-50 rounded-xl p-2.5">
          <p className="text-xs font-semibold text-red-600 mb-1">Overdue Assignments</p>
          {overdue.map((o, i) => (
            <p key={i} className="text-xs text-gray-600">{o.name} — <span className="text-red-500">{o.course} ({o.daysOverdue}d overdue)</span></p>
          ))}
        </div>
      )}
    </div>
  );
}
