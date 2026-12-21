import Link from 'next/link';

const activities = [
  { id: 1, action: 'Jane Mwangi submitted annual leave request', time: '5 min ago', icon: 'ri-calendar-line', color: 'bg-orange-100 text-orange-600' },
  { id: 2, action: 'Peter Otieno completed Safety Training module', time: '1 hr ago', icon: 'ri-graduation-cap-line', color: 'bg-blue-100 text-blue-600' },
  { id: 3, action: 'New applicant: Software Engineer position', time: '3 hrs ago', icon: 'ri-briefcase-line', color: 'bg-purple-100 text-purple-600' },
  { id: 4, action: 'Performance review: Finance Dept completed', time: '5 hrs ago', icon: 'ri-star-line', color: 'bg-yellow-100 text-yellow-600' },
  { id: 5, action: 'Alice Odhiambo onboarding initiated', time: '6 hrs ago', icon: 'ri-user-add-line', color: 'bg-pink-100 text-pink-600' },
];

export default function DashboardActivity() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-800 text-sm">Recent Activity</h3>
        <Link href="/analytics" className="text-xs font-medium cursor-pointer hover:underline" style={{ color: '#b828a0' }}>View all</Link>
      </div>
      <div className="space-y-3">
        {activities.map(a => (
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
  );
}
