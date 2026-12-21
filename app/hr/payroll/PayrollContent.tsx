'use client';
import { useState } from 'react';
import EmployeeMasterTab from './EmployeeMasterTab';
import MonthlyVariablesTab from './MonthlyVariablesTab';
import ValidationTab from './ValidationTab';
import ExportTab from './ExportTab';
import ReconciliationTab from './ReconciliationTab';
import PayrollReportsTab from './PayrollReportsTab';

const tabs = [
  { id: 'master', label: 'Employee Master', icon: 'ri-team-line' },
  { id: 'variables', label: 'Monthly Variables', icon: 'ri-exchange-dollar-line' },
  { id: 'validation', label: 'Validation', icon: 'ri-shield-check-line' },
  { id: 'export', label: 'Export & Audit Log', icon: 'ri-upload-cloud-line' },
  { id: 'reconciliation', label: 'Reconciliation', icon: 'ri-scales-3-line' },
  { id: 'reports', label: 'Reports', icon: 'ri-bar-chart-2-line' },
];

const statsBar = [
  { label: 'Active Employees', value: '87', icon: 'ri-group-line', color: 'text-pink-600', bg: 'bg-pink-50' },
  { label: 'April 2026 Payroll', value: 'KES 7.91M', icon: 'ri-money-dollar-circle-line', color: 'text-purple-600', bg: 'bg-purple-50' },
  { label: 'Variables Pending', value: '3', icon: 'ri-time-line', color: 'text-orange-600', bg: 'bg-orange-50' },
  { label: 'Validation Warnings', value: '3', icon: 'ri-error-warning-line', color: 'text-yellow-600', bg: 'bg-yellow-50' },
  { label: 'Export Cut-off', value: 'Apr 25', icon: 'ri-calendar-event-line', color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'Last Export', value: 'Mar 25', icon: 'ri-checkbox-circle-line', color: 'text-green-600', bg: 'bg-green-50' },
];

export default function PayrollContent() {
  const [activeTab, setActiveTab] = useState('master');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-6 gap-3">
        {statsBar.map((stat, i) => (
          <div key={i} className={`${stat.bg} rounded-xl p-3 flex items-center gap-3`}>
            <div className={`w-8 h-8 flex items-center justify-center rounded-lg bg-white shadow-sm ${stat.color}`}>
              <i className={`${stat.icon} text-base`}></i>
            </div>
            <div>
              <p className="text-xs text-gray-500 leading-tight">{stat.label}</p>
              <p className={`text-sm font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-3">
        <div className="w-5 h-5 flex items-center justify-center text-amber-600 flex-shrink-0"><i className="ri-calendar-event-line text-base"></i></div>
        <p className="text-sm text-amber-800"><strong>April 2026 Payroll Cycle:</strong> Monthly variables cut-off is <strong>April 25, 2026</strong>. Ensure all new hires, terminations, and variable entries are reviewed before export. 3 variables are still pending review.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200 overflow-x-auto">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm whitespace-nowrap cursor-pointer transition-all border-b-2 ${activeTab === tab.id ? 'border-pink-600 text-pink-700 font-semibold bg-pink-50/50' : 'border-transparent text-gray-600 hover:text-gray-800 hover:bg-gray-50'}`}>
              <div className="w-4 h-4 flex items-center justify-center">
                <i className={`${tab.icon} text-sm`}></i>
              </div>
              {tab.label}
            </button>
          ))}
        </div>
        <div className="p-5">
          {activeTab === 'master' && <EmployeeMasterTab />}
          {activeTab === 'variables' && <MonthlyVariablesTab />}
          {activeTab === 'validation' && <ValidationTab />}
          {activeTab === 'export' && <ExportTab />}
          {activeTab === 'reconciliation' && <ReconciliationTab />}
          {activeTab === 'reports' && <PayrollReportsTab />}
        </div>
      </div>
    </div>
  );
}
