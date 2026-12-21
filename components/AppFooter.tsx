'use client';

import { usePathname } from 'next/navigation';

const fixedSidebarRoutes = ['/hr', '/admin', '/hod', '/hos', '/finance', '/intern'];

export default function AppFooter() {
  const pathname = usePathname();
  const sidebarOpen = fixedSidebarRoutes.some(path => pathname === path || pathname?.startsWith(`${path}/`));

  return (
    <footer className={`fixed inset-x-0 bottom-0 z-20 flex min-h-11 items-center justify-between gap-4 bg-[#801b70] px-4 py-3 text-xs text-white sm:px-6 ${sidebarOpen ? 'lg:left-64' : ''}`}>
      <p>
        <strong>Copyright © 2025-2026 </strong>
        <a href="https://uwezo.go.ke/" target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">UWEZO FUND</a>
        <span>. All rights reserved.</span>
      </p>
      <span className="shrink-0 lowercase">uwezo fund</span>
    </footer>
  );
}
