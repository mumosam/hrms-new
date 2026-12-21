'use client';
import { useState } from 'react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import AuthGuard from './AuthGuard';
import { useAuth } from '../lib/authContext';
import NotificationBell from '../lib/notificationBell';
import ProfileDropdown from './ProfileDropdown';

interface HRLayoutProps {
  children: React.ReactNode;
  title: string;
  breadcrumb?: string;
  plain?: boolean;
}

export default function HRLayout({ children, title, breadcrumb, plain }: HRLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();

  if (plain) {
    return <>{children}</>;
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <header className="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-white border-b border-gray-100 flex items-center px-4 lg:px-6 z-30 shadow-sm gap-3">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg hover:bg-gray-100 cursor-pointer" aria-label="Open menu">
            <i className="ri-menu-line text-xl" style={{ color: '#B22698' }}></i>
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400">HR Portal — {user?.dept || 'Human Resources'}</p>
            <h1 className="text-sm lg:text-base font-bold text-gray-800 truncate">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <ProfileDropdown />
          </div>
        </header>
        <main className="lg:ml-64 pt-16 flex-1">
          <div className="p-4 lg:p-6">
            {children}
          </div>
        </main>
        <div className="lg:ml-64">
          <Footer />
        </div>
      </div>
    </AuthGuard>
  );
}
