'use client';
import { useState } from 'react';
import RBACTab from './RBACTab';
import AuditLogTab from './AuditLogTab';
import DocumentsTab from './DocumentsTab';
import NotificationsEngineTab from './NotificationsEngineTab';
import ImportExportTab from './ImportExportTab';
import SecurityTab from './SecurityTab';
import LocalizationTab from './LocalizationTab';
import ReportBuilderTab from './ReportBuilderTab';
import UserManagementTab from './UserManagementTab';
import DepartmentsTab from './DepartmentsTab';
import EmployeesContent from '../hr/employees/EmployeesContent';
import LeaveContent from '../hr/leave/LeaveContent';
import TrainingModuleContent from '../hr/training/TrainingModuleContent';
import PayrollContent from '../hr/payroll/PayrollContent';
import RecruitmentContent from '../hr/recruitment/RecruitmentContent';
import PerformancePage from '../hr/performance/page';
import AnalyticsPage from '../hr/analytics/page';

const TABS = [
  { id: 'users', label: 'User Management', icon: 'ri-user-settings-line', desc: 'System user accounts & roles' },
  { id: 'departments', label: 'Departments', icon: 'ri-building-line', desc: 'Add a department and allocate its HOD' },
  { id: 'employees', label: 'Employees Module', icon: 'ri-team-line', desc: 'Reuses the shared employee module' },
  { id: 'rbac', label: 'Access Control', icon: 'ri-shield-keyhole-line', desc: 'Role permissions matrix' },
  { id: 'audit', label: 'Audit Log', icon: 'ri-history-line', desc: 'Full system activity trail' },
  { id: 'documents', label: 'Documents', icon: 'ri-folder-3-line', desc: 'Central document repository' },
  { id: 'notifications', label: 'Notifications', icon: 'ri-notification-3-line', desc: 'Templates & SMTP config' },
  { id: 'import_export', label: 'Import / Export', icon: 'ri-exchange-line', desc: 'Bulk data & GDPR tools' },
  { id: 'security', label: 'Security', icon: 'ri-lock-password-line', desc: 'Sessions, passwords, 2FA' },
  { id: 'localization', label: 'Localization', icon: 'ri-earth-line', desc: 'Language, timezone, currency' },
  { id: 'reports', label: 'Report Builder', icon: 'ri-file-chart-line', desc: 'Custom reports & schedules' },
  { id: 'leave', label: 'Leave Management', icon: 'ri-calendar-line', desc: 'Leave requests & balances' },
  { id: 'training', label: 'Training & Development', icon: 'ri-graduation-cap-line', desc: 'Learning, requests & programs' },
  { id: 'payroll', label: 'Payroll', icon: 'ri-money-dollar-circle-line', desc: 'Payroll master, variables & reports' },
  { id: 'performance', label: 'Performance Appraisals', icon: 'ri-bar-chart-line', desc: 'Appraisal tracking & approvals' },
  { id: 'recruitment', label: 'Recruitment Management', icon: 'ri-briefcase-line', desc: 'Hiring, candidates and offers' },
  { id: 'analytics', label: 'Analytics & Alerts', icon: 'ri-pie-chart-line', desc: 'Analytics, alerts and notifications' },
];

export default function AdminContent() {
  const [activeTab, setActiveTab] = useState('users');
  const current = TABS.find(t => t.id === activeTab);

  return (
    <div className="flex gap-5">
      <aside className="w-56 flex-shrink-0">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-20">
          <div className="px-4 py-3 border-b border-gray-100" style={{ background: 'linear-gradient(135deg, #b828a0 0%, #8a1e78 100%)' }}>
            <p className="text-white text-xs font-semibold uppercase tracking-wider">System Infrastructure</p>
            <p className="text-pink-200 text-xs mt-0.5">Super Admin Only</p>
          </div>
          <nav className="p-2">
            {TABS.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left mb-0.5 cursor-pointer transition-all ${activeTab === tab.id ? 'text-white' : 'text-gray-600 hover:bg-pink-50'}`}
                style={activeTab === tab.id ? { background: '#b828a0' } : {}}>
                <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
                  <i className={`${tab.icon} text-base`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold truncate">{tab.label}</p>
                  <p className={`text-xs truncate ${activeTab === tab.id ? 'text-pink-200' : 'text-gray-400'}`}>{tab.desc}</p>
                </div>
              </button>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-800">{current?.label || 'Admin'}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{current?.desc || ''}</p>
        </div>
        {activeTab === 'users' && <UserManagementTab />}
        {activeTab === 'departments' && <DepartmentsTab />}
        {activeTab === 'employees' && <EmployeesContent disableLayout />}
        {activeTab === 'rbac' && <RBACTab />}
        {activeTab === 'audit' && <AuditLogTab />}
        {activeTab === 'documents' && <DocumentsTab />}
        {activeTab === 'notifications' && <NotificationsEngineTab />}
        {activeTab === 'import_export' && <ImportExportTab />}
        {activeTab === 'security' && <SecurityTab />}
        {activeTab === 'localization' && <LocalizationTab />}
        {activeTab === 'reports' && <ReportBuilderTab />}
        {activeTab === 'leave' && <LeaveContent />}
        {activeTab === 'training' && <TrainingModuleContent />}
        {activeTab === 'payroll' && <PayrollContent />}
        {activeTab === 'performance' && <PerformancePage />}
        {activeTab === 'recruitment' && <RecruitmentContent />}
        {activeTab === 'analytics' && <AnalyticsPage />}
      </div>
    </div>
  );
}
