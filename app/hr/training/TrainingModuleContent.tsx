'use client';
import { useState } from 'react';
import HRLayout from '../../../components/HRLayout';
import TrainingNeedsTab from './TrainingNeedsTab';
import TrainingRecordsTab from './TrainingRecordsTab';
import TrainingProgramsTab from './TrainingProgramsTab';
import { trainingRecords } from './trainingModuleData';
import { useTrainingStore } from '../../../lib/trainingStore';

const TABS = [
  { id: 'programs', label: 'Programs', icon: 'ri-book-open-line' },
  { id: 'needs', label: 'Needs & Requests', icon: 'ri-questionnaire-line' },
  { id: 'records', label: 'Training Records', icon: 'ri-history-line' },
];

export default function TrainingModuleContent() {
  const [activeTab, setActiveTab] = useState('programs');
  const { trainingReqs } = useTrainingStore();

  const pendingRequests = trainingReqs.filter(r => r.currentStage === 'HR' && r.status === 'Submitted').length;
  const missingCerts = trainingRecords.filter(r => r.certStatus === 'Missing').length;

  return (
    <HRLayout title="Training & Development" breadcrumb="HR">
      {missingCerts > 0 && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3">
          <div className="w-5 h-5 flex items-center justify-center flex-shrink-0">
            <i className="ri-alarm-warning-line text-red-600"></i>
          </div>
          <p className="text-sm text-red-700 font-medium">{missingCerts} participant(s) have not uploaded their training certificates. Auto-reminders sent weekly.</p>
          <button onClick={() => setActiveTab('records')} className="ml-auto text-xs text-red-600 font-semibold cursor-pointer whitespace-nowrap hover:underline">View Records →</button>
        </div>
      )}

      <div className="mb-5">
        <div className="overflow-x-auto">
          <div className="flex gap-1 bg-white rounded-xl shadow-sm border border-gray-100 p-1 min-w-max">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap transition-all ${activeTab === t.id ? 'text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                style={activeTab === t.id ? { background: '#B22698' } : {}}>
                <div className="w-4 h-4 flex items-center justify-center">
                  <i className={`${t.icon} text-sm`}></i>
                </div>
                {t.label}
                {t.id === 'needs' && pendingRequests > 0 && (
                  <span className="ml-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{pendingRequests}</span>
                )}
                {t.id === 'records' && missingCerts > 0 && (
                  <span className="ml-1 bg-orange-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-bold">{missingCerts}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {activeTab === 'programs' && <TrainingProgramsTab />}
      {activeTab === 'needs' && <TrainingNeedsTab />}
      {activeTab === 'records' && <TrainingRecordsTab />}
    </HRLayout>
  );
}
