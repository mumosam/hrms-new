'use client';
import { useState, useEffect } from 'react';
export default function Footer() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="border-t border-gray-100 bg-white py-4 px-6">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400">
          Uwezo Fund HRMS v2.0 · {year} · All rights reserved.
        </p>
        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span className="cursor-pointer hover:text-gray-600 transition-colors">Privacy Policy</span>
          <span className="w-1 h-1 rounded-full bg-gray-300"></span>
          <span className="cursor-pointer hover:text-gray-600 transition-colors">Terms of Use</span>
          <span className="w-1 h-1 rounded-full bg-gray-300"></span>
          <span className="cursor-pointer hover:text-gray-600 transition-colors">Support</span>
        </div>
      </div>
    </footer>
  );
}