'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '../lib/authContext';

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const dashboardHref = user?.role === 'admin'
    ? '/admin'
    : user?.role === 'hr'
    ? '/hr'
    : user?.role === 'hod'
    ? '/hod'
    : user?.role === 'hos'
    ? '/hos'
    : user?.role === 'finance'
    ? '/finance'
    : user?.role === 'employee'
    ? user.isIntern
      ? '/intern'
      : '/employee'
    : '/dashboard';

  const basePath = pathname?.startsWith('/hr') ? '/hr' : user?.role === 'admin' ? '/hr' : '';

  const navItems = [
    { href: dashboardHref, icon: 'ri-dashboard-line', label: 'Dashboard' },
    { href: `${basePath}/employees`, icon: 'ri-team-line', label: 'Employees' },
    ...(user?.role === 'hr' ? [{ href: '/hr/my-leave', icon: 'ri-calendar-event-line', label: 'My Leave' }] : []),
    { href: `${basePath}/leave`, icon: 'ri-calendar-check-line', label: 'Leave Management' },
    { href: `${basePath}/training`, icon: 'ri-graduation-cap-line', label: 'Training & Development' },
    { href: `${basePath}/payroll`, icon: 'ri-money-dollar-circle-line', label: 'Payroll' },
    ...(user?.role === 'hr' ? [{ href: `${basePath}/performance`, icon: 'ri-bar-chart-line', label: 'SPAS Administration' }] : [{ href: `${basePath}/performance`, icon: 'ri-bar-chart-line', label: 'Performance Appraisals' }]),
    { href: `${basePath}/recruitment`, icon: 'ri-briefcase-line', label: 'Recruitment Management' },
    { href: `${basePath}/analytics`, icon: 'ri-pie-chart-2-line', label: 'Analytics & Alerts' },
  ].filter(item => user?.role !== 'hr' || (item.label !== 'Payroll' && item.label !== 'Recruitment Management'));

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href);

  const sidebarContent = (
    <aside className="h-full w-64 flex flex-col" style={{ background: '#801b70', minHeight: '100vh' }}>
      <div className="flex flex-col items-center py-6 px-4 border-b border-white/20">
        <Image src="https://static.readdy.ai/image/724ebe353b2be7ddbcbd1af9bf145acb/1129a928a47473f2ca8ce9477fd8f692.png" alt="Uwezo Fund Logo" width={64} height={64} className="rounded-full mb-2 bg-white p-1 shadow-lg" />
        <span className="text-white font-bold text-base leading-tight text-center">Uwezo Fund</span>
        <span className="text-pink-200 text-xs mt-1">HR Management System</span>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3">
        {navItems.map((item) => {
          const active = isActive(item.href);
          if (item.label === 'SPAS Administration') return <div key={item.href} className="mb-1">
            <div className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left ${active ? 'bg-white/25 text-white font-semibold border-l-[3px] border-yellow-300 pl-2.5' : 'text-pink-100'}`}>
              <span className="flex h-5 w-5 items-center justify-center"><i className={`${item.icon} text-lg`}></i></span><span className="flex-1 text-sm">SPAS Administration</span>
            </div>
            <div className="ml-5 mt-1 space-y-0.5 border-l border-white/20 pl-2">{[
              ['staff', 'Individual Targets'], ['quarterly', 'Quarterly Activities'], ['supervisor', 'Supervisor Evaluation'], ['appraisee', 'Appraisee Evaluation'], ['workplan', 'Work Plan'], ['quarterly-report', 'Quarterly Report'], ['spas', 'SPAS Form'], ['archive', 'PAS Form - Archived'], ['guidelines', 'PAS Guidelines'],
            ].map(([section, label]) => { const href = `${item.href}?section=${section}`; const selected = pathname.startsWith(item.href) && searchParams.get('section') === section; return <Link key={section} href={href} onClick={handleNavClick} className={`block rounded-md px-2.5 py-2 text-xs leading-4 ${selected ? 'bg-white/20 font-semibold text-white' : 'text-pink-100 hover:bg-white/10 hover:text-white'}`}>{label}</Link>; })}</div>
          </div>;
          return (
            <Link key={item.href} href={item.href} onClick={handleNavClick}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-1 transition-all cursor-pointer whitespace-nowrap ${active ? 'bg-white/25 text-white font-semibold border-l-[3px] border-yellow-300 pl-2.5' : 'text-pink-100 hover:bg-white/15 hover:text-white'}`}>
              <div className="w-5 h-5 flex items-center justify-center">
                <i className={`${item.icon} text-lg`}></i>
              </div>
              <span className="text-sm">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-white/20">
        <Link href="/profile" onClick={handleNavClick} className="flex items-center gap-3 cursor-pointer hover:bg-white/10 rounded-xl px-2 py-2 transition-all">
          <div className="w-9 h-9 rounded-full bg-white/20 border border-white/40 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.avatar || 'AD'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm font-semibold truncate">{user?.name || 'Admin User'}</p>
            <p className="text-pink-200 text-xs truncate capitalize">{user?.role === 'admin' ? 'System Administrator' : 'HR Manager'}</p>
          </div>
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block fixed left-0 top-0 h-screen w-64 z-40">
        {sidebarContent}
      </div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/50" onClick={onClose}></div>
          <div className="relative w-64 h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
