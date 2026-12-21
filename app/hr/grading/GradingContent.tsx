'use client';
import { useState } from 'react';
import HRLayout from '../../../components/HRLayout';
import CategoryMasterTab from './CategoryMasterTab';
import GradeScaleTab from './GradeScaleTab';
import DeptMatrixTab from './DeptMatrixTab';
import PositionMappingTab from './PositionMappingTab';
import GradeHistoryTab from './GradeHistoryTab';
import GradingReportsTab from './GradingReportsTab';

const TABS = [
  { id: 'categories', label: 'Employee Categories', icon: 'ri-user-settings-line' },
  { id: 'grades', label: 'Grade Scale', icon: 'ri-medal-line' },
  { id: 'deptmatrix', label: 'Dept. Matrix', icon: 'ri-grid-line' },
  { id: 'positions', label: 'Position Mapping', icon: 'ri-map-pin-line' },
  { id: 'history', label: 'Grade History', icon: 'ri-history-line' },
  { id: 'reports', label: 'Reports', icon: 'ri-bar-chart-2-line' },
];

export default function GradingContent() {
  const [activeTab, setActiveTab] = useState('categories');

  return (
    <HRLayout title="Employee Categories & Grading" breadcrumb="HR">
      <div className="mb-5">
        <div className="flex items-center justify-between mb-1">
          <div>
            <h2 className="text-lg font-bold text-gray-800">Employee Category & Grade Management</h2>
            <p className="text-sm text-gray-500 mt-0.5">Classify employees into categories and manage grade levels for consistent HR management</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-green-700 bg-green-100 px-3 py-1.5 rounded-full font-medium">
              <div className="w-4 h-4 flex items-center justify-center"><i className="ri-checkbox-circle-line text-green-600"></i></div>
              Grade Changes Auto-Notify Payroll
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full" style={{ background: '#fdf0fb', color: '#b828a0' }}>
              <div className="w-4 h-4 flex items-center justify-center"><i className="ri-lock-line"></i></div>
              Salary Data Encrypted
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-5 overflow-hidden">
        <div className="flex overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap border-b-2 transition-all ${activeTab === tab.id ? 'border-b-2' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
              style={activeTab === tab.id ? { color: '#b828a0', borderColor: '#b828a0', background: '#fdf0fb' } : {}}>
              <div className="w-4 h-4 flex items-center justify-center">
                <i className={`${tab.icon} text-sm`}></i>
              </div>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        {activeTab === 'categories' && <CategoryMasterTab />}
        {activeTab === 'grades' && <GradeScaleTab />}
        {activeTab === 'deptmatrix' && <DeptMatrixTab />}
        {activeTab === 'positions' && <PositionMappingTab />}
        {activeTab === 'history' && <GradeHistoryTab />}
        {activeTab === 'reports' && <GradingReportsTab />}
      </div>
    </HRLayout>
  );
}
