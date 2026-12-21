'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../../lib/authContext';
import EmployeeLayout from '../../../components/EmployeeLayout';
import PerformanceSubmissionControl, { PerformanceReviewFeedback } from '../../../components/PerformanceSubmissionControl';
import { Appraisal, PIP, initialAppraisals, COMPANY_GOALS, DEPARTMENT_GOALS, RATING_LABELS, RATING_BG, ALL_EMPLOYEES, getDeptGoals } from '../../hr/performance/performanceData';
import SelfAssessmentForm from './SelfAssessmentForm';
import WorkPlanCard, { WorkPlan } from './WorkPlanCard';
import KPIGauge, { KPIType } from './KPIGauge';
import QuarterlyTargetCard, { QuarterlyTargetType } from './QuarterlyTargetCard';
import IPICard, { IPIType } from './IPICard';
import { motion } from 'framer-motion';
import { usePerformanceStore } from '../../../lib/performanceStore';
import { formatDateOnly } from '../../../lib/dateOnly';
import PerformanceDetailFields from '../../../components/PerformanceDetailFields';
import PerformanceReportingPanel from '../../../components/PerformanceReportingPanel';
import OrderedPerformanceItems from '../../../components/OrderedPerformanceItems';
import EditablePIPRecord from '../../../components/EditablePIPRecord';
import EmployeeAppraisalRecords from '../../../components/EmployeeAppraisalRecords';
import { PERFORMANCE_NAV_ITEMS } from '../../../lib/performanceNavigation';
import IndividualTargetsPanel from '../../../components/IndividualTargetsPanel';
import QuarterlyActivitiesPanel from '../../../components/QuarterlyActivitiesPanel';
import AppraiseeEvaluationPanel from '../../../components/AppraiseeEvaluationPanel';
import WorkPlanReportPanel from '../../../components/WorkPlanReportPanel';
import QuarterlyReportPanel from '../../../components/QuarterlyReportPanel';
import SpasFormPanel from '../../../components/SpasFormPanel';
import ArchivedPasFormPanel from '../../../components/ArchivedPasFormPanel';
import PasGuidelinesFrame from '../../../components/PasGuidelinesFrame';
import {
  fetchPerformanceData,
  createWorkPlan,
  updateWorkPlan,
  createKpi,
  updateKpi,
  createQuarterlyTarget,
  updateQuarterlyTarget,
  createIpi,
  updateIpi,
} from '../../../lib/performanceApi';

const BRAND = '#b828a0';

export default function EmployeePerformancePage() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { 
    getDeptTargets, 
    fetchDeptTargets, 
    getCommentsFor, 
    markRead, 
    comments 
  } = usePerformanceStore();
  const [organizationalObjectives, setOrganizationalObjectives] = useState<any[]>(COMPANY_GOALS);
  const [supervisorName, setSupervisorName] = useState('');
  
  const empId = user?.employeeId || user?.id || 'UF001';

  // 🔥 Fetch department targets when user loads
  useEffect(() => {
    if (user?.dept) {
      fetchDeptTargets(user.dept);
    }
  }, [user?.dept]);
  useEffect(() => {
    fetch('/api/performance/company-goals').then(r => r.ok ? r.json() : []).then(rows => { if (Array.isArray(rows)) setOrganizationalObjectives(rows); }).catch(() => {});
    fetch('/api/performance/employee-detail?metadata=1').then(r => r.ok ? r.json() : null).then(data => {
      const name = data?.departmentHead?.name || '';
      if (name) { setSupervisorName(name); setNewWorkPlan(current => ({ ...current, supervisor: name })); }
    }).catch(() => {});
  }, []);

  const DEPT_TARGETS = getDeptTargets(user?.dept || '');

  const [appraisals, setAppraisals] = useState<Appraisal[]>(initialAppraisals);
  const [assessingAppraisal, setAssessingAppraisal] = useState<Appraisal | null>(null);
  const [viewAppraisal, setViewAppraisal] = useState<Appraisal | null>(null);
  const [showAIPIP, setShowAIPIP] = useState(false);
  const [aiPipForm, setAiPipForm] = useState({ improvementAreas: '', actionPlan: '', successMetrics: '', duration: '90 days' as '30 days' | '60 days' | '90 days', startDate: '' });
  const [pipDetails, setPipDetails] = useState<Record<string, string>>({});

  const [workPlans, setWorkPlans] = useState<WorkPlan[]>([]);
  const [showAddWorkPlan, setShowAddWorkPlan] = useState(false);
  const [newWorkPlan, setNewWorkPlan] = useState({ objective: '', keyResultArea: '', specificActivities: '', expectedOutputs: '', expectedOutcomes: '', performanceIndicators: '', annualTargets: '', weight: '', startDate: '', dueDate: '', supervisor: '', requiredResources: '', linkedTargetId: '', status: 'Not Started' as 'Not Started' | 'In Progress' | 'Completed' });

  const [kpis, setKpis] = useState<KPIType[]>([]);
  const [showAddKPI, setShowAddKPI] = useState(false);
  const [newKPI, setNewKPI] = useState<{ title: string; description: string; targetValue: string; measurementMethod: string; frequency: 'Monthly' | 'Quarterly' | 'Annual'; targetDeadline: string; weight: string; linkedGoalId: string }>({ title: '', description: '', targetValue: '', measurementMethod: '', frequency: 'Monthly', targetDeadline: '', weight: '', linkedGoalId: '' });
  const [kpiDetails, setKpiDetails] = useState<Record<string, string>>({ 'Performance Status': 'Not Started' });

  const [ipis, setIpis] = useState<IPIType[]>([]);
  const [showAddIPI, setShowAddIPI] = useState(false);
  const [newIPI, setNewIPI] = useState({ workPlanTaskId: '', indicatorName: '', target: '', measurementCriteria: '', expectedPerformance: '' });
  const [ipiDetails, setIpiDetails] = useState<Record<string, string>>({ Status: 'Not Started' });
  const [pips, setPips] = useState<PIP[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [activeModule, setActiveModule] = useState<'planning' | 'workPlanReport' | 'monitoring' | 'quarterlyActivities' | 'quarterlyReport' | 'appraisals' | 'appraiseeEvaluation' | 'spasForm' | 'pasArchived' | 'individualTargets' | 'guidelines'>('individualTargets');

  useEffect(() => {
    const section = searchParams.get('section');
    const selected = PERFORMANCE_NAV_ITEMS.find(item => item.section === section);
    if (selected) setActiveModule(selected.module);
  }, [searchParams]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // 🔥 Fetch performance data
  useEffect(() => {
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;

    const load = async () => {
      setIsLoading(true);
      try {
        const data = await fetchPerformanceData(employeeIdentifier);
        setWorkPlans(data.workPlans);
        setKpis(data.kpis);
        setQuarterlyTargets(data.quarterlyTargets);
        setIpis(data.ipis);
        const mappedPips = data.pips.map((pip: any) => ({
          ...pip,
          improvementAreas: Array.isArray(pip.improvementAreas) ? pip.improvementAreas : [],
          checkIns: pip.checkIns || [],
        }));
        setPips(mappedPips as PIP[]);
      } catch (error) {
        console.error('Error loading performance data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [user?.employeeId, user?.id]);

  const [quarterlyTargets, setQuarterlyTargets] = useState<QuarterlyTargetType[]>([]);
  const [showAddQuarterly, setShowAddQuarterly] = useState(false);
  const [newQuarterly, setNewQuarterly] = useState({ quarter: 'Q1', year: '2026', title: '', kpiMeasurement: '', expectedOutcome: '', completionTimeline: '', linkedWorkPlanId: '', status: 'Not Started' as 'Not Started' | 'In Progress' | 'Completed' });
  const [quarterlyDetails, setQuarterlyDetails] = useState<Record<string, string>>({});
  const updateDetails = (setter: (value: Record<string, string> | ((current: Record<string, string>) => Record<string, string>)) => void) => (key: string, value: string) => setter(current => ({ ...current, [key]: value }));

  const myAppraisals = appraisals.filter(a => a.employeeId === empId);
  const myPIPs = pips.filter(p => p.employeeId === empId);
  const emp = ALL_EMPLOYEES.find(e => e.id === empId);

  // 🔥 FIX: Get comments for the employee - using the actual employee ID
  const employeeIdForComments = user?.employeeId || user?.id || '';
  
  // First try using getCommentsFor from the store
  let myComments = getCommentsFor(employeeIdForComments);
  
  // If no comments found, try filtering all comments directly
  if (myComments.length === 0 && comments.length > 0) {
    myComments = comments.filter(c => {
      const matchesEmployeeNumber = c.employeeId === user?.employeeId;
      const matchesEmployeeId = c.employeeId === user?.id;
      const matchesEmpId = c.employeeId === empId;
      const containsEmployeeNumber = c.employeeId?.includes(user?.employeeId || '') || (user?.employeeId || '').includes(c.employeeId || '');
      return matchesEmployeeNumber || matchesEmployeeId || matchesEmpId || containsEmployeeNumber;
    });
  }

  const unreadComments = myComments.filter(c => !c.read);

  console.log('🔍 Employee Performance Comments Debug:');
  console.log('  user.employeeId:', user?.employeeId);
  console.log('  user.id:', user?.id);
  console.log('  empId:', empId);
  console.log('  Total comments in store:', comments.length);
  console.log('  My comments (from getCommentsFor):', getCommentsFor(employeeIdForComments).length);
  console.log('  My comments (filtered):', myComments.length);
  console.log('  Unread comments:', unreadComments.length);
  console.log('  All comments:', comments.map(c => ({ 
    id: c.id, 
    employeeId: c.employeeId, 
    itemTitle: c.itemTitle, 
    comment: c.comment,
    commentBy: c.commentBy,
    itemType: c.itemType
  })));

  const handleSave = (updated: Appraisal) => {
    setAppraisals(prev => prev.map(a => a.id === updated.id ? updated : a));
    setAssessingAppraisal(null);
  };

  const handleGenerateAIPIP = () => {
    if (!emp) return;
    const rating = myAppraisals[0]?.overallRating || 0;
    const dept = emp.dept;
    const role = emp.position;

    const aiImprovementAreas = [
      `Improve ${role.toLowerCase()} core competencies and technical skills relevant to ${dept} operations`,
      `Enhance productivity and timeliness in delivering assigned tasks and departmental targets`,
      `Strengthen communication and collaboration within the ${dept} team and cross-functional units`,
      `Demonstrate measurable improvement in quality of work outputs and adherence to SOPs`,
    ];

    const aiActionPlan = [
      `Week 1-2: Conduct skills gap assessment with HOD (${emp.hod}) and enroll in targeted training programs`,
      `Week 3-4: Implement daily task planning and weekly progress reporting to direct supervisor`,
      `Week 5-8: Participate in peer mentoring sessions and complete at least 2 knowledge-sharing workshops`,
      `Week 9-10: Undertake a mini-project with clear deliverables to demonstrate applied learning`,
      `Week 11-12: Final evaluation meeting with HOD and HR to review progress against PIP objectives`,
    ].join('\n');

    const aiSuccessMetrics = [
      `Achieve minimum performance rating of 3.0/5.0 in the next quarterly appraisal (up from ${rating.toFixed(1)})`,
      `Submit 100% of assigned tasks on time with zero quality complaints for 60 consecutive days`,
      `Complete at least one relevant professional development course with certificate submission`,
      `Receive positive feedback from at least 2 peers and direct supervisor on teamwork and collaboration`,
    ].join('\n');

    setAiPipForm(f => ({
      ...f,
      improvementAreas: aiImprovementAreas.join('\n'),
      actionPlan: aiActionPlan,
      successMetrics: aiSuccessMetrics,
      startDate: f.startDate || new Date().toISOString().split('T')[0],
    }));
  };

  const handleCreateEmployeePIP = async () => {
    if (!emp || !aiPipForm.startDate) return;
    const daysMap = { '30 days': 30, '60 days': 60, '90 days': 90 };
    const start = new Date(aiPipForm.startDate);
    const end = new Date(start);
    end.setDate(end.getDate() + daysMap[aiPipForm.duration]);
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    try {
      const response = await fetch('/api/performance/pips', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId: employeeIdentifier, triggerRating: myAppraisals[0]?.overallRating || 0, appraisalPeriod: myAppraisals[0]?.period || 'Current review period', startDate: aiPipForm.startDate, endDate: end.toISOString().slice(0, 10), duration: aiPipForm.duration, improvementAreas: aiPipForm.improvementAreas.split('\n').filter(Boolean), actionPlan: aiPipForm.actionPlan, successMetrics: aiPipForm.successMetrics, supervisor: emp.hod, detailsJson: pipDetails }) });
      if (!response.ok) throw new Error('Could not save PIP');
      const savedPip = await response.json();
      setPips(previous => [savedPip, ...previous]);
      setShowAIPIP(false);
      setPipDetails({});
    } catch (error) {
      console.error('Failed to save PIP:', error);
      showToast('Error saving PIP');
      return;
    }
    setAiPipForm({ improvementAreas: '', actionPlan: '', successMetrics: '', duration: '90 days', startDate: '' });
  };

  const handleUpdateWorkPlan = async (planId: string, updates: Partial<WorkPlan>) => {
    const updated = await updateWorkPlan(planId, updates);
    if (updated) {
      setWorkPlans(prev => prev.map(wp => (wp.id === planId ? updated : wp)));
      return true;
    }
    return false;
  };

  const handleAddWorkPlan = async () => {
    if ([newWorkPlan.objective, newWorkPlan.keyResultArea, newWorkPlan.specificActivities, newWorkPlan.expectedOutcomes, newWorkPlan.performanceIndicators, newWorkPlan.annualTargets, newWorkPlan.startDate, newWorkPlan.dueDate, newWorkPlan.requiredResources].some(value => !String(value || '').trim())) {
      showToast('Please complete all work plan fields');
      return;
    }
    if (new Date(newWorkPlan.dueDate) < new Date(newWorkPlan.startDate)) { showToast('Due Date must be on or after Start Date'); return; }
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    setIsLoading(true);
    try {
      const saved = await createWorkPlan({
        employeeId: employeeIdentifier,
        objective: newWorkPlan.objective,
        target: newWorkPlan.annualTargets,
        keyResultArea: newWorkPlan.keyResultArea,
        specificActivities: newWorkPlan.specificActivities,
        expectedOutputs: '',
        expectedOutcomes: newWorkPlan.expectedOutcomes,
        performanceIndicators: newWorkPlan.performanceIndicators,
        annualTargets: newWorkPlan.annualTargets,
        weight: 0,
        startDate: newWorkPlan.startDate,
        dueDate: newWorkPlan.dueDate,
        supervisor: supervisorName || newWorkPlan.supervisor,
        requiredResources: newWorkPlan.requiredResources,
        linkedTargetId: newWorkPlan.linkedTargetId,
        status: newWorkPlan.status,
      });
      if (saved) {
        setWorkPlans(prev => [...prev, saved]);
        setNewWorkPlan({ objective: '', keyResultArea: '', specificActivities: '', expectedOutputs: '', expectedOutcomes: '', performanceIndicators: '', annualTargets: '', weight: '', startDate: '', dueDate: '', supervisor: '', requiredResources: '', linkedTargetId: '', status: 'Not Started' });
        setShowAddWorkPlan(false);
        showToast('Work plan saved successfully');
      } else {
        showToast('Error saving work plan');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddKPI = async () => {
    if (!newKPI.title || !newKPI.targetValue) return;
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    setIsLoading(true);
    try {
      const saved = await createKpi({
        employeeId: employeeIdentifier,
        title: newKPI.title,
        description: newKPI.description,
        targetValue: newKPI.targetValue,
        measurementMethod: newKPI.measurementMethod,
        frequency: newKPI.frequency,
        targetDeadline: newKPI.targetDeadline,
        linkedGoalId: newKPI.linkedGoalId,
        detailsJson: kpiDetails,
      });
      if (saved) {
        setKpis(prev => [...prev, saved]);
        setKpiDetails({ 'Performance Status': 'Not Started' });
        setNewKPI({ title: '', description: '', targetValue: '', measurementMethod: '', frequency: 'Monthly', targetDeadline: '', weight: '', linkedGoalId: '' });
        setShowAddKPI(false);
        showToast('KPI saved successfully');
      } else {
        showToast('Error saving KPI');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddIPI = async () => {
    if (!newIPI.indicatorName?.trim()) return;
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    const linkedPlan = workPlans.find(plan => plan.id === newIPI.workPlanTaskId) || workPlans[0];
    const workPlanId = linkedPlan?.id || '';
    const taskTitle = linkedPlan?.specificActivities || linkedPlan?.objective || '';
    if (!workPlanId) {
      showToast('Create a work plan first');
      return;
    }
    setIsLoading(true);
    try {
      const saved = await createIpi({
        employeeId: employeeIdentifier,
        workPlanId,
        workPlanTaskId: '',
        indicatorName: newIPI.indicatorName,
        target: newIPI.target,
        measurementCriteria: newIPI.measurementCriteria,
        expectedPerformance: newIPI.expectedPerformance,
        taskTitle,
        detailsJson: ipiDetails,
      });
      if (saved) {
        setIpis(prev => [...prev, saved]);
        setIpiDetails({ Status: 'Not Started' });
        setNewIPI({ workPlanTaskId: '', indicatorName: '', target: '', measurementCriteria: '', expectedPerformance: '' });
        setShowAddIPI(false);
        showToast('IPI saved successfully');
      } else {
        showToast('Error saving IPI');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddQuarterly = async () => {
    if (!newQuarterly.title || !newQuarterly.kpiMeasurement) return;
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    setIsLoading(true);
    try {
      const saved = await createQuarterlyTarget({
        employeeId: employeeIdentifier,
        title: newQuarterly.title,
        quarter: newQuarterly.quarter,
        year: Number(newQuarterly.year),
        target: newQuarterly.kpiMeasurement,
        kpiMeasurement: newQuarterly.kpiMeasurement,
        expectedOutcome: newQuarterly.expectedOutcome,
        completionTimeline: newQuarterly.completionTimeline,
        weight: 0,
        linkedWorkPlanId: newQuarterly.linkedWorkPlanId,
        status: newQuarterly.status,
        detailsJson: quarterlyDetails,
      });
      if (saved) {
        setQuarterlyTargets(prev => [...prev, saved]);
        setQuarterlyDetails({});
        setNewQuarterly({ quarter: 'Q1', year: '2026', title: '', kpiMeasurement: '', expectedOutcome: '', completionTimeline: '', linkedWorkPlanId: '', status: 'Not Started' });
        setShowAddQuarterly(false);
        showToast('Quarterly target saved successfully');
      } else {
        showToast('Error saving quarterly target');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const statusColors: Record<string, string> = {
    'Pending Self-Assessment': 'bg-yellow-100 text-yellow-700',
    'Submitted': 'bg-blue-100 text-blue-700',
    'Pending HOD Approval': 'bg-amber-100 text-amber-700',
    'Approved by HOD': 'bg-purple-100 text-purple-700',
    'Completed': 'bg-green-100 text-green-700',
  };

  return (
    <EmployeeLayout title="My Performance">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}
      {isLoading && !['individualTargets', 'quarterlyActivities', 'appraiseeEvaluation', 'workPlanReport', 'quarterlyReport', 'spasForm', 'pasArchived', 'guidelines'].includes(activeModule) && (
        <div className="fixed inset-0 bg-black/30 z-[200] flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-700">Saving...</span>
          </div>
        </div>
      )}
      {!user && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-10 text-center text-gray-500">
          Loading…
        </div>
      )}
      {!['individualTargets', 'quarterlyActivities', 'appraiseeEvaluation', 'workPlanReport', 'quarterlyReport', 'spasForm', 'pasArchived', 'guidelines'].includes(activeModule) && <PerformanceReviewFeedback />}
      {myComments.length > 0 && !['individualTargets', 'quarterlyActivities', 'appraiseeEvaluation', 'workPlanReport', 'quarterlyReport', 'spasForm', 'pasArchived', 'guidelines'].includes(activeModule) && (
        <div className="mb-4 bg-purple-50 border border-purple-300 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 mb-2">
            <i className="ri-chat-3-line text-purple-600"></i>
            <p className="text-sm font-semibold text-purple-800">
              {unreadComments.length > 0 ? `${unreadComments.length} new ` : ''}
              Feedback from your HOD ({myComments.length} total)
            </p>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {myComments.map(c => (
              <div key={c.id} className={`bg-white rounded-lg px-3 py-2.5 border ${c.read ? 'border-gray-200' : 'border-purple-200'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{c.itemType.toUpperCase()}</span>
                  <span className="text-xs font-medium text-gray-700">{c.itemTitle}</span>
                  <span className="text-xs text-gray-400">{formatDateOnly(c.createdAt)}</span>
                  {!c.read && <span className="text-xs bg-purple-600 text-white px-1.5 py-0.5 rounded-full">New</span>}
                </div>
                <p className="text-sm text-gray-700">{c.comment}</p>
                <p className="text-xs text-gray-400 mt-1">From: <strong>{c.commentBy}</strong> ({c.commentByRole})</p>
                {!c.read && (
                  <button onClick={() => markRead(c.id)} className="mt-1 text-xs text-purple-600 hover:text-purple-800 cursor-pointer flex items-center gap-1">
                    <i className="ri-check-line"></i> Mark as read
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeModule === 'workPlanReport' && <WorkPlanReportPanel />}
      {activeModule === 'planning' && <>
      {/* Work Plan Section */}
      <div className="space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5"
          >
            <div className="mb-4">
              <div className="text-center"><h3 className="font-bold text-gray-800">My Work Plan 2026</h3><p className="text-xs text-gray-500 mt-0.5">Based on departmental targets set by your HOD</p></div>
              <button onClick={() => setShowAddWorkPlan(true)}
                className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
                style={{ background: BRAND }}>
                <i className="ri-add-line"></i> Add Work Plan
              </button>
            </div>

            {showAddWorkPlan && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                <h4 className="font-semibold text-gray-700 text-sm mb-3">New Work Plan</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Linked Departmental Target</label>
                    <select value={newWorkPlan.linkedTargetId} onChange={e => setNewWorkPlan(p => ({ ...p, linkedTargetId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8 cursor-pointer">
                      <option value="">Select target...</option>
                      {DEPT_TARGETS.map(t => <option key={t.id} value={t.id}>{t.title.slice(0, 50)}...</option>)}
                    </select>
                  </div>
                  {([['objective','Organizational Objective'],['keyResultArea','Key Responsibility'],['specificActivities','Specific Activities'],['expectedOutcomes','Expected Outcomes'],['performanceIndicators','Performance Indicators'],['annualTargets','Annual Targets'],['startDate','Start Date'],['dueDate','Due Date'],['requiredResources','Required Resources']] as const).map(([key,label]) => <label key={key} className="text-xs font-medium text-gray-600">{label} *{key === 'objective' ? <select required value={newWorkPlan.objective} onChange={e => setNewWorkPlan(p => ({ ...p, objective: e.target.value }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"><option value="">Select an organizational objective</option>{organizationalObjectives.map(goal => <option key={goal.id} value={goal.title}>{goal.title}</option>)}</select> : key === 'startDate' || key === 'dueDate' ? <input type="date" value={newWorkPlan[key]} min={key === 'dueDate' ? newWorkPlan.startDate || undefined : undefined} onChange={e => setNewWorkPlan(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" /> : <textarea rows={key === 'specificActivities' || key === 'requiredResources' ? 3 : 2} value={newWorkPlan[key]} onChange={e => setNewWorkPlan(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" />}</label>)}
                  <label className="text-xs font-medium text-gray-600">Work plan status<select value={newWorkPlan.status} onChange={e => setNewWorkPlan(p => ({ ...p, status: e.target.value as typeof p.status }))} className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label>
                  <label className="text-xs font-medium text-gray-600">Supervisor<input value={supervisorName || newWorkPlan.supervisor || 'HOD not assigned'} readOnly className="mt-1 w-full rounded-lg border border-gray-200 bg-gray-100 px-3 py-2 text-sm" /></label>
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => setShowAddWorkPlan(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                  <button onClick={handleAddWorkPlan} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save Work Plan</button>
                </div>
              </div>
            )}

            <OrderedPerformanceItems items={workPlans} getId={p => p.id} getTitle={p => p.objective || p.target || 'Work plan'} getSummary={p => p.specificActivities || p.keyResultArea || ''} getStatus={p => p.status} getDate={p => p.startDate || p.dueDate} emptyMessage="No work plans yet." renderItem={plan => {
                const wpComments = myComments.filter(c => c.itemId === plan.id && c.itemType === 'workplan');
                return (
                  <div key={plan.id}>
                    <WorkPlanCard
                      plan={plan}
                      deptTargetTitle={DEPT_TARGETS.find(t => t.id === plan.linkedTargetId)?.title}
                      onUpdate={async updatedPlan => {
                        const success = await handleUpdateWorkPlan(updatedPlan.id, updatedPlan);
                        if (success) setWorkPlans(prev => prev.map(wp => (wp.id === updatedPlan.id ? updatedPlan : wp)));
                        else showToast('Could not save work plan changes');
                        return success;
                      }}
                    />
                    {wpComments.map(c => (
                      <div key={c.id} className="mt-2 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2.5">
                        <div className="flex items-center gap-2 mb-1">
                          <i className="ri-chat-3-line text-purple-600 text-sm"></i>
                          <span className="text-xs font-semibold text-purple-700">HOD Comment — {formatDateOnly(c.createdAt)}</span>
                          {!c.read && <span className="text-xs bg-purple-600 text-white px-1.5 py-0.5 rounded-full">New</span>}
                        </div>
                        <p className="text-xs text-gray-700">{c.comment}</p>
                        <p className="text-xs text-purple-500 mt-1">From: <strong>{c.commentBy}</strong></p>
                      </div>
                    ))}
                  </div>
                );
            }} />
          </motion.div>
        </div>

      {/* KPIs Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <h3 className="text-center font-bold text-gray-800">My Key Performance Indicators</h3>
            <button onClick={() => setShowAddKPI(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
              style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add KPI
            </button>
          </div>

          {showAddKPI && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
              <h4 className="font-semibold text-gray-700 text-sm mb-3">New KPI</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">KPI Title *</label>
                  <input value={newKPI.title} onChange={e => setNewKPI(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. Customer Satisfaction Score" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Description</label>
                  <textarea value={newKPI.description} onChange={e => setNewKPI(p => ({ ...p, description: e.target.value }))} rows={2} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none resize-none" placeholder="What this KPI measures" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Target Value *</label>
                  <input value={newKPI.targetValue} onChange={e => setNewKPI(p => ({ ...p, targetValue: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. 90% or 4.5/5" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Frequency</label>
                  <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                    {(['Monthly','Quarterly','Annual'] as const).map(f => (
                      <button key={f} onClick={() => setNewKPI(p => ({ ...p, frequency: f }))}
                        className={`flex-1 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${newKPI.frequency === f ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Target Deadline</label>
                  <input type="date" value={newKPI.targetDeadline} onChange={e => setNewKPI(p => ({ ...p, targetDeadline: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <div className="basis-full"><PerformanceDetailFields fields={['Actual Value', 'Achievement Percentage', 'Performance Status']} values={kpiDetails} onChange={updateDetails(setKpiDetails)} /></div>
                <button onClick={() => setShowAddKPI(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                <button onClick={handleAddKPI} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save KPI</button>
              </div>
            </motion.div>
          )}

          <OrderedPerformanceItems items={kpis} getId={k => k.id} getTitle={k => k.title} getSummary={k => k.description} getStatus={k => { try { const details = typeof k.detailsJson === 'string' ? JSON.parse(k.detailsJson || '{}') : k.detailsJson || {}; return details['Performance Status'] || details.Status || 'Not Started'; } catch { return 'Not Started'; } }} getDate={k => k.targetDeadline} renderItem={(k, i) => {
              const kpiComments = myComments.filter(c => c.itemId === k.id && c.itemType === 'kpi');
              return (
                <div key={k.id}>
                  <KPIGauge
                    kpi={k}
                    index={i}
                    onUpdate={async updated => {
                      const saved = await updateKpi(updated.id, updated);
                      if (saved) {
                        setKpis(prev => prev.map(x => (x.id === saved.id ? saved : x)));
                        showToast('KPI updated successfully');
                        return true;
                      } else {
                        showToast('Error updating KPI');
                        return false;
                      }
                    }}
                  />
                  {kpiComments.map(c => (
                    <div key={c.id} className="mt-2 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2.5">
                      <div className="flex items-center gap-2 mb-1">
                        <i className="ri-chat-3-line text-purple-600 text-sm"></i>
                        <span className="text-xs font-semibold text-purple-700">HOD Comment — {formatDateOnly(c.createdAt)}</span>
                        {!c.read && <span className="text-xs bg-purple-600 text-white px-1.5 py-0.5 rounded-full">New</span>}
                      </div>
                      <p className="text-xs text-gray-700">{c.comment}</p>
                    </div>
                  ))}
                </div>
              );
            }} />
        </div>

      {/* Quarterly Targets Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <h3 className="text-center font-bold text-gray-800">Quarterly Targets</h3>
            <button onClick={() => setShowAddQuarterly(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
              style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add Target
            </button>
          </div>

          {showAddQuarterly && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
              <h4 className="font-semibold text-gray-700 text-sm mb-3">New Quarterly Target</h4>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium text-gray-600 block mb-1">Quarter</label><select value={newQuarterly.quarter} onChange={e => setNewQuarterly(p => ({ ...p, quarter: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">{['Q1','Q2','Q3','Q4'].map(q => <option key={q}>{q}</option>)}</select></div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Financial Year</label>
                  <input value={newQuarterly.year} onChange={e => setNewQuarterly(p => ({ ...p, year: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Linked Workplan Activity</label>
                  <select value={newQuarterly.linkedWorkPlanId} onChange={e => setNewQuarterly(p => ({ ...p, linkedWorkPlanId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8 cursor-pointer"><option value="">Select work plan...</option>{workPlans.map(w => <option key={w.id} value={w.id}>{w.objective}</option>)}</select>
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Quarterly Target *</label>
                  <input value={newQuarterly.title} onChange={e => setNewQuarterly(p => ({ ...p, title: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="What you aim to achieve this quarter" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Target Measurement *</label>
                  <input value={newQuarterly.kpiMeasurement} onChange={e => setNewQuarterly(p => ({ ...p, kpiMeasurement: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="How progress is measured" />
                </div>
                <div className="col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1">Expected Outcome</label>
                  <input value={newQuarterly.expectedOutcome} onChange={e => setNewQuarterly(p => ({ ...p, expectedOutcome: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="Final deliverable or result" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Completion Timeline</label>
                  <input type="date" value={newQuarterly.completionTimeline} onChange={e => setNewQuarterly(p => ({ ...p, completionTimeline: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" />
                </div>
                <div><label className="text-xs font-medium text-gray-600 block mb-1">Status</label><select value={newQuarterly.status} onChange={e => setNewQuarterly(p => ({ ...p, status: e.target.value as typeof p.status }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => setShowAddQuarterly(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                <button onClick={handleAddQuarterly} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save Target</button>
              </div>
            </motion.div>
          )}

          <OrderedPerformanceItems items={quarterlyTargets} getId={q => q.id} getTitle={q => q.title || 'Quarterly target'} getSummary={q => q.expectedOutcome || ''} getStatus={q => String(q.status || '')} getDate={q => `${q.year || ''}-0${String(q.quarter || 'Q1').slice(-1)}-01`} renderItem={(q, i) => {
              const qtComments = myComments.filter(c => c.itemId === q.id && c.itemType === 'quarterly');
              return (
                <div key={q.id}>
                  <QuarterlyTargetCard
                    target={q}
                    index={i}
                    workPlanTitle={workPlans.find(w => w.id === q.linkedWorkPlanId)?.objective}
                    onUpdate={async updated => {
                      const saved = await updateQuarterlyTarget(updated.id, updated);
                      if (saved) {
                        setQuarterlyTargets(prev => prev.map(x => (x.id === saved.id ? saved : x)));
                        showToast('Quarterly target updated successfully');
                        return true;
                      } else {
                        showToast('Error updating quarterly target');
                        return false;
                      }
                    }}
                  />
                  {qtComments.map(c => (
                    <div key={c.id} className="mt-2 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2.5">
                      <div className="flex items-center gap-2 mb-1">
                        <i className="ri-chat-3-line text-purple-600 text-sm"></i>
                        <span className="text-xs font-semibold text-purple-700">HOD Comment — {formatDateOnly(c.createdAt)}</span>
                        {!c.read && <span className="text-xs bg-purple-600 text-white px-1.5 py-0.5 rounded-full">New</span>}
                      </div>
                      <p className="text-xs text-gray-700">{c.comment}</p>
                    </div>
                  ))}
                </div>
              );
            }} />
        </div>

      {/* IPIs Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <div>
              <h3 className="text-center font-bold text-gray-800">My Individual Performance Indicators (IPIs)</h3>
              <p className="text-xs text-gray-500 mt-0.5">Linked to work plan activities for effectiveness measurement</p>
            </div>
            <button onClick={() => setShowAddIPI(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
              style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add IPI
            </button>
          </div>

          {showAddIPI && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-4">
              <h4 className="font-semibold text-gray-700 text-sm mb-3">New IPI</h4>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Linked Work Plan Activity *</label>
                  <select value={newIPI.workPlanTaskId} onChange={e => setNewIPI(p => ({ ...p, workPlanTaskId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8 cursor-pointer">
                    <option value="">Select activity...</option>
                    {workPlans.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.specificActivities || plan.objective}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Indicator Name *</label>
                  <input value={newIPI.indicatorName} onChange={e => setNewIPI(p => ({ ...p, indicatorName: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. Reports submitted before Friday deadline" />
                </div>
                <div>
                  <div>
                    <label className="text-xs font-medium text-gray-600 block mb-1">Target</label>
                    <input value={newIPI.target} onChange={e => setNewIPI(p => ({ ...p, target: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. 100%" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Measurement Criteria</label>
                  <input value={newIPI.measurementCriteria} onChange={e => setNewIPI(p => ({ ...p, measurementCriteria: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="How this indicator is measured" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1">Expected Performance</label>
                  <input value={newIPI.expectedPerformance} onChange={e => setNewIPI(p => ({ ...p, expectedPerformance: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="Expected level of performance" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <div className="basis-full"><PerformanceDetailFields fields={['Status', 'Indicator Description', 'Annual Target', 'Quarterly Target', 'Verification Method']} values={ipiDetails} onChange={updateDetails(setIpiDetails)} /></div>
                <button onClick={() => setShowAddIPI(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                <button onClick={handleAddIPI} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save IPI</button>
              </div>
            </motion.div>
          )}

          <OrderedPerformanceItems items={ipis} getId={ipi => ipi.id} getTitle={ipi => ipi.indicatorName || 'Individual indicator'} getSummary={ipi => ipi.expectedPerformance || ipi.measurementCriteria || ''} getStatus={ipi => { try { const details = typeof ipi.detailsJson === 'string' ? JSON.parse(ipi.detailsJson || '{}') : ipi.detailsJson || {}; return details.Status || `${ipi.progress || 0}% progress`; } catch { return `${ipi.progress || 0}% progress`; } }} renderItem={(ipi, i) => {
              const ipiComments = myComments.filter(c => c.itemId === ipi.id && c.itemType === 'ipi');
              return (
                <div key={ipi.id}>
                  <IPICard
                    ipi={ipi}
                    index={i}
                    onUpdate={async updated => {
                      const saved = await updateIpi(updated.id, updated);
                      if (saved) {
                        setIpis(prev => prev.map(x => (x.id === saved.id ? saved : x)));
                        showToast('IPI updated successfully');
                        return true;
                      } else {
                        showToast('Error updating IPI');
                        return false;
                      }
                    }}
                  />
                  {ipiComments.map(c => (
                    <div key={c.id} className="mt-2 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2.5">
                      <div className="flex items-center gap-2 mb-1">
                        <i className="ri-chat-3-line text-purple-600 text-sm"></i>
                        <span className="text-xs font-semibold text-purple-700">HOD Comment — {formatDateOnly(c.createdAt)}</span>
                        {!c.read && <span className="text-xs bg-purple-600 text-white px-1.5 py-0.5 rounded-full">New</span>}
                      </div>
                      <p className="text-xs text-gray-700">{c.comment}</p>
                    </div>
                  ))}
                </div>
              );
            }} />
        </div>

      <section className="mt-6 rounded-xl border border-gray-100 bg-white p-5">
        <div className="mb-2 text-center"><h3 className="font-semibold text-gray-900">Performance Improvement Plan</h3><p className="mt-1 text-sm text-gray-500">PIPs are initiated by your HOD after a low appraisal rating or an explicit request. You can view and update plans assigned to you below.</p></div>
        {false && showAIPIP && <div className="mt-4 max-h-[75vh] space-y-4 overflow-y-auto rounded-lg border bg-gray-50 p-4">
          <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium text-gray-700">Start date<input type="date" value={aiPipForm.startDate} onChange={e => setAiPipForm(f => ({ ...f, startDate: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" /></label><label className="text-sm font-medium text-gray-700">Duration<select value={aiPipForm.duration} onChange={e => setAiPipForm(f => ({ ...f, duration: e.target.value as typeof f.duration }))} className="mt-1 w-full rounded-lg border bg-white p-2"><option>30 days</option><option>60 days</option><option>90 days</option></select></label>
          <label className="text-sm font-medium text-gray-700 sm:col-span-2">Identified performance gap<textarea value={pipDetails['Identified Performance Gap'] || ''} onChange={e => setPipDetails(p => ({ ...p, 'Identified Performance Gap': e.target.value }))} rows={2} className="mt-1 w-full rounded-lg border bg-white p-2" /></label><label className="text-sm font-medium text-gray-700">Related workplan activity<input value={pipDetails['Related Workplan Activity'] || ''} onChange={e => setPipDetails(p => ({ ...p, 'Related Workplan Activity': e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" /></label><label className="text-sm font-medium text-gray-700">Related KPI/IPI<input value={pipDetails['Related KPI/IPI'] || ''} onChange={e => setPipDetails(p => ({ ...p, 'Related KPI/IPI': e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" /></label></div>
          <PerformanceDetailFields fields={['Expected Performance', 'Current Performance', 'Root Cause', 'Improvement Objectives', 'Corrective Actions', 'Support/Training Required', 'Responsible Officer', 'Review Date']} values={pipDetails} onChange={updateDetails(setPipDetails)} />
          <div className="flex flex-wrap justify-end gap-2"><button onClick={() => setShowAIPIP(false)} className="rounded-lg border bg-white px-4 py-2 text-sm">Cancel</button><button onClick={handleGenerateAIPIP} className="rounded-lg border bg-white px-4 py-2 text-sm">Suggest details</button><button onClick={handleCreateEmployeePIP} className="rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{ background: BRAND }}>Save PIP</button></div>
        </div>}
        <OrderedPerformanceItems items={myPIPs} getId={pip => pip.id} getTitle={pip => pip.appraisalPeriod || 'Performance improvement plan'} getSummary={pip => (Array.isArray(pip.improvementAreas) ? pip.improvementAreas.join(', ') : String(pip.improvementAreas || ''))} getStatus={pip => pip.status || ''} getDate={pip => pip.startDate} renderItem={pip => <EditablePIPRecord pip={pip} onSaved={updated => setPips(current => current.map(record => record.id === updated.id ? { ...record, ...updated } as PIP : record))} />} />
      </section>
      <div className="mt-8 rounded-xl border border-gray-100 bg-white p-5"><h3 className="font-semibold text-gray-900">Submit your plan for HOD approval</h3><p className="mt-1 text-sm text-gray-500">Work must not begin until your HOD approves the workplan.</p><PerformanceSubmissionControl stage="planning" /></div>
      </>}

      {activeModule === 'monitoring' && <PerformanceReportingPanel />}
      {activeModule === 'quarterlyActivities' && <QuarterlyActivitiesPanel />}
      {activeModule === 'quarterlyReport' && <QuarterlyReportPanel />}
      {activeModule === 'spasForm' && <SpasFormPanel />}
      {activeModule === 'pasArchived' && <ArchivedPasFormPanel />}
      {activeModule === 'appraiseeEvaluation' && <AppraiseeEvaluationPanel />}
      {activeModule === 'individualTargets' && <IndividualTargetsPanel />}
      {activeModule === 'guidelines' && <PasGuidelinesFrame />}
      {activeModule === 'appraisals' && <section className="mt-6 space-y-4"><div><h3 className="text-center text-lg font-semibold text-gray-900">Performance Appraisals &amp; Recommendations</h3><p className="mt-1 text-center text-sm text-gray-500">View and download supervisor evaluations, SPAS forms and your appraisal records.</p></div><EmployeeAppraisalRecords /></section>}

      {assessingAppraisal && (
        <SelfAssessmentForm
          appraisal={assessingAppraisal}
          onSave={handleSave}
          onClose={() => setAssessingAppraisal(null)}
        />
      )}

      {viewAppraisal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between" style={{ background: '#b828a0' }}>
              <div>
                <h2 className="text-white font-bold">Appraisal Details — {viewAppraisal.period}</h2>
                <p className="text-pink-200 text-xs">{viewAppraisal.status}</p>
              </div>
              <button onClick={() => setViewAppraisal(null)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <i className="ri-close-line text-white text-xl"></i>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {viewAppraisal.companyGoalRatings.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 text-sm mb-3">Company Goal Ratings</h4>
                  <div className="space-y-2">
                    {viewAppraisal.companyGoalRatings.map(r => {
                      const goal = COMPANY_GOALS.find(g => g.id === r.goalId);
                      return (
                        <div key={r.goalId} className="border border-gray-100 rounded-xl p-3">
                          <p className="text-sm font-medium text-gray-800 mb-2">{goal?.title}</p>
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="text-xs text-gray-400">Self</p>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RATING_BG[r.selfRating]}`}>{r.selfRating}/5</span>
                            </div>
                            {r.hodRating && (
                              <div>
                                <p className="text-xs text-gray-400">HOD</p>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${RATING_BG[r.hodRating]}`}>{r.hodRating}/5</span>
                              </div>
                            )}
                          </div>
                          {r.selfComment && <p className="text-xs text-gray-500 mt-1 italic">"{r.selfComment}"</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {viewAppraisal.hodComments && (
                <div className="rounded-xl p-4" style={{ background: '#fdf2fb', border: '1px solid #f0c0ec' }}>
                  <p className="text-xs font-semibold mb-1" style={{ color: '#b828a0' }}>HOD Feedback</p>
                  <p className="text-sm text-gray-700">{viewAppraisal.hodComments}</p>
                </div>
              )}
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setViewAppraisal(null)} className="w-full py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 cursor-pointer whitespace-nowrap">Close</button>
            </div>
          </div>
        </div>
      )}
    </EmployeeLayout>
  );
}
