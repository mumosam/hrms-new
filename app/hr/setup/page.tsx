'use client';
import { useState } from 'react';
import HRLayout from '../../../components/HRLayout';
import { useAuth } from '../../../lib/authContext';
import OrgStructureSection from './OrgStructureSection';
import GradeScaleSection from './GradeScaleSection';
import PoliciesSection from './PoliciesSection';
import CalendarSection from './CalendarSection';
import NumberingRulesSection from './NumberingRulesSection';
import VendorsSection from './VendorsSection';
import CommitteesSection from './CommitteesSection';
import ReportTemplatesSection from './ReportTemplatesSection';
import AuditLogPanel from './AuditLogPanel';

const SECTIONS = [
  { id: 'org', label: 'Organization Structure', icon: 'ri-organization-chart' },
  { id: 'grades', label: 'Employee Categories & Grades', icon: 'ri-medal-line' },
  { id: 'policies', label: 'Company Policies', icon: 'ri-file-list-3-line' },
  { id: 'calendar', label: 'Calendar Configuration', icon: 'ri-calendar-2-line' },
  { id: 'numbering', label: 'Numbering Rules', icon: 'ri-barcode-line' },
  { id: 'vendors', label: 'Vendors & Providers', icon: 'ri-building-2-line' },
  { id: 'committees', label: 'Committee Setup', icon: 'ri-group-3-line' },
  { id: 'reports', label: 'Report Templates', icon: 'ri-file-chart-line' },
  { id: 'audit', label: 'Audit Log', icon: 'ri-history-line' },
];

export default function SetupPage() {
  const { user } = useAuth();
  const [active, setActive] = useState('org');

  if (user?.role !== 'admin') {
    return (
      <HRLayout title="System Setup" breadcrumb="HR">
        <div className="flex flex-col items-center justify-center min-h-96">
          <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mb-4">
            <i className="ri-lock-2-line text-4xl text-red-400"></i>
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
          <p className="text-gray-500 text-sm text-center max-w-xs">This module is only accessible to HR Super Administrators. Contact your system administrator for access.</p>
        </div>
      </HRLayout>
    );
  }

  return (
    <HRLayout title="System Setup & Configuration" breadcrumb="HR Admin">
      <div className="flex gap-5">
        <aside className="w-56 flex-shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-20">
            <div className="px-4 py-3 border-b border-gray-100" style={{ background: 'linear-gradient(135deg, #b828a0 0%, #8a1e78 100%)' }}>
              <p className="text-white text-xs font-semibold uppercase tracking-wider">Configuration</p>
              <p className="text-pink-200 text-xs mt-0.5">Super Admin Only</p>
            </div>
            <nav className="p-2">
              {SECTIONS.map(s => (
                <button key={s.id} onClick={() => setActive(s.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-medium cursor-pointer transition-all mb-0.5 whitespace-nowrap ${active === s.id ? 'text-white' : 'text-gray-600 hover:bg-pink-50'}`}
                  style={active === s.id ? { background: '#b828a0' } : {}}>
                  <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                    <i className={`${s.icon} text-base`}></i>
                  </div>
                  <span className="truncate">{s.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          {active === 'org' && <OrgStructureSection />}
          {active === 'grades' && <GradeScaleSection />}
          {active === 'policies' && <PoliciesSection />}
          {active === 'calendar' && <CalendarSection />}
          {active === 'numbering' && <NumberingRulesSection />}
          {active === 'vendors' && <VendorsSection />}
          {active === 'committees' && <CommitteesSection />}
          {active === 'reports' && <ReportTemplatesSection />}
          {active === 'audit' && <AuditLogPanel />}
        </div>
      </div>
    </HRLayout>
  );
}
