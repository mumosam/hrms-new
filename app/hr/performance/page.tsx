'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import HRLayout from '../../../components/HRLayout';
import GoalsTab from './GoalsTab';
import StaffPerformanceTab from './StaffPerformanceTab';
import InternAppraisalRecords from '../../../components/InternAppraisalRecords';
import HODPerformanceInbox from '../../../components/HODPerformanceInbox';
import PerformanceAppraisalApprovalQueue from '../../../components/PerformanceAppraisalApprovalQueue';
import QuarterlyReportPanel from '../../../components/QuarterlyReportPanel';
import SpasFormPanel from '../../../components/SpasFormPanel';
import ArchivedPasFormPanel from '../../../components/ArchivedPasFormPanel';
import IndividualTargetsPanel from '../../../components/IndividualTargetsPanel';
import QuarterlyActivitiesPanel from '../../../components/QuarterlyActivitiesPanel';
import AppraiseeEvaluationPanel from '../../../components/AppraiseeEvaluationPanel';
import WorkPlanReportPanel from '../../../components/WorkPlanReportPanel';
import SupervisorEvaluationPanel from '../../../components/SupervisorEvaluationPanel';
import PasGuidelinesFrame from '../../../components/PasGuidelinesFrame';

const tabs = [
  { id: 'goals', label: 'Goals & Objectives', icon: 'ri-flag-line' },
  { id: 'staff', label: 'Staff Performance', icon: 'ri-team-line' },
  { id: 'intern-evaluations', label: 'Intern Evaluations', icon: 'ri-file-list-3-line' },
  { id: 'appraisal-approvals', label: 'Appraisal Approvals', icon: 'ri-checkbox-circle-line' },
  { id: 'hod-submissions', label: 'HOD Submissions', icon: 'ri-send-plane-line' },
] as const;
type MainTab = typeof tabs[number]['id'];

export default function PerformancePage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<MainTab>('goals');
  const activeSection = searchParams.get('section') || '';
  if (activeSection === 'staff') return <HRLayout title="Individual Targets" breadcrumb="SPAS Administration"><IndividualTargetsPanel /></HRLayout>;
  if (activeSection === 'quarterly') return <HRLayout title="Quarterly Activities" breadcrumb="SPAS Administration"><QuarterlyActivitiesPanel /></HRLayout>;
  if (activeSection === 'supervisor') return <HRLayout title="Supervisor Evaluation" breadcrumb="SPAS Administration"><SupervisorEvaluationPanel /></HRLayout>;
  if (activeSection === 'appraisee') return <HRLayout title="Appraisee Evaluation" breadcrumb="SPAS Administration"><AppraiseeEvaluationPanel /></HRLayout>;
  if (activeSection === 'workplan') return <HRLayout title="Work Plan" breadcrumb="SPAS Administration"><WorkPlanReportPanel /></HRLayout>;
  if (activeSection === 'guidelines') return <HRLayout title="PAS Guidelines" breadcrumb="SPAS Administration"><PasGuidelinesFrame /></HRLayout>;
  if (activeSection === 'quarterly-report') return <HRLayout title="Quarterly Report" breadcrumb="SPAS Administration"><QuarterlyReportPanel /></HRLayout>;
  if (activeSection === 'spas') return <HRLayout title="SPAS Form" breadcrumb="SPAS Administration"><SpasFormPanel /></HRLayout>;
  if (activeSection === 'archive') return <HRLayout title="PAS Form - Archived" breadcrumb="SPAS Administration"><ArchivedPasFormPanel /></HRLayout>;
  const sectionTitles: Record<string, string> = { goals: 'Department Objectives', staff: 'Individual Targets', quarterly: 'Quarterly Activities', supervisor: 'Supervisor Evaluation', appraisee: 'Appraisee Evaluation', workplan: 'Work Plan', 'quarterly-report': 'Quarterly Report', spas: 'SPAS Form' };
  const hasPortalSection = Boolean(searchParams.get('section'));
  return <HRLayout title={hasPortalSection ? sectionTitles[activeSection] || 'SPAS Administration' : 'Performance Appraisals'} breadcrumb="HR">
    {!hasPortalSection && <div className="mb-6 overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="flex min-w-max">
      {tabs.map(tab => <button key={tab.id} onClick={() => setActiveTab(tab.id)} className="flex items-center gap-2 border-b-2 px-5 py-3.5 text-sm font-medium whitespace-nowrap" style={activeTab === tab.id ? { color: '#b828a0', borderColor: '#b828a0', background: 'rgba(178,38,152,0.03)' } : { color: '#6b7280', borderColor: 'transparent' }}><i className={tab.icon}></i>{tab.label}</button>)}
    </div></div>}
    {activeTab === 'goals' && <GoalsTab />}
    {activeTab === 'staff' && <StaffPerformanceTab />}
    {activeTab === 'intern-evaluations' && <InternAppraisalRecords audience="hr" />}
    {activeTab === 'appraisal-approvals' && <PerformanceAppraisalApprovalQueue />}
    {activeTab === 'hod-submissions' && <><HODPerformanceInbox />{activeSection === 'supervisor' && <div className="mt-6"><PerformanceAppraisalApprovalQueue /></div>}</>}
  </HRLayout>;
}
