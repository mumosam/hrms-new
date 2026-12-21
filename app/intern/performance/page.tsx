'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '../../../lib/authContext';
import InternLayout from '../../../components/InternLayout';
import PerformanceSubmissionControl, { PerformanceReviewFeedback } from '../../../components/PerformanceSubmissionControl';
import { initialAppraisals, Appraisal, PIP, RATING_LABELS, RATING_BG, COMPANY_GOALS } from '../../hr/performance/performanceData';
import SelfAssessmentForm from '../../employee/performance/SelfAssessmentForm';
import WorkPlanCard, { WorkPlan, WorkPlanTask } from '../../employee/performance/WorkPlanCard';
import KPIGauge, { KPIType } from '../../employee/performance/KPIGauge';
import QuarterlyTargetCard, { QuarterlyTargetType } from '../../employee/performance/QuarterlyTargetCard';
import IPICard, { IPIType } from '../../employee/performance/IPICard';
import { motion } from 'framer-motion';
import { usePerformanceStore } from '../../../lib/performanceStore';
import { updateKpi, updateQuarterlyTarget, updateIpi } from '../../../lib/performanceApi';
import { formatDateOnly } from '../../../lib/dateOnly';
import PerformanceDetailFields from '../../../components/PerformanceDetailFields';
import PerformanceReportingPanel from '../../../components/PerformanceReportingPanel';
import OrderedPerformanceItems from '../../../components/OrderedPerformanceItems';
import EditablePIPRecord from '../../../components/EditablePIPRecord';
import InternAppraisalRecords from '../../../components/InternAppraisalRecords';
import { PERFORMANCE_NAV_ITEMS } from '../../../lib/performanceNavigation';
import IndividualTargetsPanel from '../../../components/IndividualTargetsPanel';
import QuarterlyActivitiesPanel from '../../../components/QuarterlyActivitiesPanel';
import AppraiseeEvaluationPanel from '../../../components/AppraiseeEvaluationPanel';
import WorkPlanReportPanel from '../../../components/WorkPlanReportPanel';
import QuarterlyReportPanel from '../../../components/QuarterlyReportPanel';
import SpasFormPanel from '../../../components/SpasFormPanel';
import ArchivedPasFormPanel from '../../../components/ArchivedPasFormPanel';
import PasGuidelinesFrame from '../../../components/PasGuidelinesFrame';

const BRAND = '#b828a0';

export default function InternPerformancePage() {
  // ========== ALL HOOKS FIRST (before any conditional returns) ==========
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { getDeptTargets, fetchDeptTargets, getCommentsFor, markRead } = usePerformanceStore();
  const [organizationalObjectives, setOrganizationalObjectives] = useState<any[]>(COMPANY_GOALS);
  const [supervisorName, setSupervisorName] = useState('');

  useEffect(() => { if (user?.dept) void fetchDeptTargets(user.dept); }, [user?.dept]);
  useEffect(() => {
    fetch('/api/performance/company-goals').then(r => r.ok ? r.json() : []).then(rows => { if (Array.isArray(rows)) setOrganizationalObjectives(rows); }).catch(() => {});
    fetch('/api/performance/employee-detail?metadata=1').then(r => r.ok ? r.json() : null).then(data => { if (data?.departmentHead?.name) setSupervisorName(data.departmentHead.name); }).catch(() => {});
  }, []);
  
  const DEPT_TARGETS = getDeptTargets(user?.dept || '');
  
  const [appraisals, setAppraisals] = useState<Appraisal[]>(initialAppraisals);
  const [assessingAppraisal, setAssessingAppraisal] = useState<Appraisal | null>(null);
  const [viewAppraisal, setViewAppraisal] = useState<Appraisal | null>(null);
  const [toast, setToast] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<'planning' | 'workPlanReport' | 'monitoring' | 'quarterlyActivities' | 'quarterlyReport' | 'appraisals' | 'appraiseeEvaluation' | 'spasForm' | 'pasArchived' | 'individualTargets' | 'guidelines'>('individualTargets');
  useEffect(() => {
    const section = searchParams.get('section');
    const selected = PERFORMANCE_NAV_ITEMS.find(item => item.section === section);
    if (selected) setActiveModule(selected.module);
  }, [searchParams]);
  
  const [workPlans, setWorkPlans] = useState<WorkPlan[]>([]);
  const [showAddWorkPlan, setShowAddWorkPlan] = useState(false);
  const [newWorkPlan, setNewWorkPlan] = useState({ objective: '', keyResultArea: '', specificActivities: '', expectedOutputs: '', expectedOutcomes: '', performanceIndicators: '', annualTargets: '', weight: '', startDate: '', dueDate: '', supervisor: '', requiredResources: '', linkedTargetId: '', status: 'Not Started' as 'Not Started' | 'In Progress' | 'Completed', progress: 0 });

  const [kpis, setKpis] = useState<KPIType[]>([]);
  const [showAddKPI, setShowAddKPI] = useState(false);
  const [newKPI, setNewKPI] = useState<{ title: string; description: string; targetValue: string; measurementMethod: string; frequency: 'Monthly' | 'Quarterly' | 'Annual'; targetDeadline: string; weight: string; linkedGoalId: string }>({ 
    title: '', description: '', targetValue: '', measurementMethod: '', frequency: 'Monthly', targetDeadline: '', weight: '', linkedGoalId: '' 
  });

  const [ipis, setIpis] = useState<IPIType[]>([]);
  const [showAddIPI, setShowAddIPI] = useState(false);
  const [newIPI, setNewIPI] = useState({ workPlanTaskId: '', workPlanId: '', indicatorName: '', target: '', measurementCriteria: '', expectedPerformance: '' });
  const [kpiDetails, setKpiDetails] = useState<Record<string, string>>({ 'Performance Status': 'Not Started' });
  const [quarterlyDetails, setQuarterlyDetails] = useState<Record<string, string>>({});
  const [ipiDetails, setIpiDetails] = useState<Record<string, string>>({ Status: 'Not Started' });
  const updateDetails = (setter: (value: Record<string, string> | ((current: Record<string, string>) => Record<string, string>)) => void) => (key: string, value: string) => setter(current => ({ ...current, [key]: value }));
  
  const [pips, setPips] = useState<PIP[]>([]);
  const [quarterlyTargets, setQuarterlyTargets] = useState<QuarterlyTargetType[]>([]);
  const [showAddQuarterly, setShowAddQuarterly] = useState(false);
  const [showAddPIP, setShowAddPIP] = useState(false);
  const [newPIP, setNewPIP] = useState({ startDate: '', duration: '90 days', identifiedGap: '', relatedActivity: '', relatedIndicator: '', expectedPerformance: '', currentPerformance: '', rootCause: '', improvementObjectives: '', correctiveActions: '', supportRequired: '', responsibleOfficer: '', reviewDate: '' });
  const [newQuarterly, setNewQuarterly] = useState({ quarter: 'Q1', year: '2026', title: '', kpiMeasurement: '', expectedOutcome: '', completionTimeline: '', linkedWorkPlanId: '', status: 'Not Started' as 'Not Started' | 'In Progress' | 'Completed' });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // Helper function to parse tasks from API response
  const parseWorkPlanTasks = (workPlan: any): WorkPlan => {
    let tasks: WorkPlanTask[] = [];
    if (workPlan.tasks) {
      if (Array.isArray(workPlan.tasks)) {
        tasks = workPlan.tasks;
      } else if (typeof workPlan.tasks === 'string') {
        try {
          tasks = JSON.parse(workPlan.tasks);
        } catch (e) {
          tasks = [];
        }
      }
    }
    return {
      id: workPlan.id,
      employeeId: workPlan.employeeId,
      objective: workPlan.objective,
      target: workPlan.target,
      keyResultArea: workPlan.keyResultArea || '',
      specificActivities: workPlan.specificActivities || '',
      expectedOutputs: workPlan.expectedOutputs || '',
      expectedOutcomes: workPlan.expectedOutcomes || '',
      performanceIndicators: workPlan.performanceIndicators || '',
      annualTargets: workPlan.annualTargets || workPlan.target || '',
      weight: workPlan.weight ?? null,
      startDate: workPlan.startDate || '',
      progress: workPlan.progress || 0,
      dueDate: workPlan.dueDate,
      supervisor: workPlan.supervisor || '',
      requiredResources: workPlan.requiredResources || '',
      status: workPlan.status || 'Not Started',
      linkedTargetId: workPlan.linkedTargetId || '',
      tasks: tasks
    };
  };

  // Load data from API on mount
  useEffect(() => {
    const loadAllData = async () => {
      const employeeIdentifier = user?.employeeId || user?.id;
      if (!employeeIdentifier) {
        console.log('No employee identifier found');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const employeeIdEncoded = encodeURIComponent(employeeIdentifier);
        
        console.log('Loading data for employee:', employeeIdentifier);
        
        // Fetch work plans
        const workPlansRes = await fetch(`/api/performance/workplans?employeeId=${employeeIdEncoded}`);
        if (workPlansRes.ok) {
          let workPlansData = await workPlansRes.json();
          console.log('Raw work plans from API:', workPlansData);
          
          if (Array.isArray(workPlansData)) {
            const parsedWorkPlans = workPlansData.map(parseWorkPlanTasks);
            setWorkPlans(parsedWorkPlans);
            console.log('Parsed work plans:', parsedWorkPlans);
          } else {
            setWorkPlans([]);
          }
        } else {
          console.error('Failed to fetch work plans:', workPlansRes.status);
          setWorkPlans([]);
        }
        
        // Fetch KPIs
        const kpisRes = await fetch(`/api/performance/kpis?employeeId=${employeeIdEncoded}`);
        if (kpisRes.ok) {
          const kpisData = await kpisRes.json();
          setKpis(Array.isArray(kpisData) ? kpisData : []);
        } else {
          setKpis([]);
        }
        
        // Fetch quarterly targets
        const quarterlyRes = await fetch(`/api/performance/quarterly?employeeId=${employeeIdEncoded}`);
        if (quarterlyRes.ok) {
          const quarterlyData = await quarterlyRes.json();
          setQuarterlyTargets(Array.isArray(quarterlyData) ? quarterlyData : []);
        } else {
          setQuarterlyTargets([]);
        }
        
        // Fetch IPIs
        const ipisRes = await fetch(`/api/performance/ipis?employeeId=${employeeIdEncoded}`);
        if (ipisRes.ok) {
          const ipisData = await ipisRes.json();
          setIpis(Array.isArray(ipisData) ? ipisData : []);
        } else {
          setIpis([]);
        }
        
        // Fetch PIPs
        const pipsRes = await fetch(`/api/performance/pips?employeeId=${employeeIdEncoded}`);
        if (pipsRes.ok) {
          const pipsData = await pipsRes.json();
          setPips(Array.isArray(pipsData) ? pipsData : []);
        } else {
          setPips([]);
        }
        
      } catch (error) {
        console.error('Error loading performance data:', error);
        showToast('Error loading data', 'error');
        setWorkPlans([]);
        setKpis([]);
        setQuarterlyTargets([]);
        setIpis([]);
        setPips([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadAllData();
  }, [user?.employeeId, user?.id]);

  // ========== CONDITIONAL RETURN ==========
  if (!user) return null;

  const empId = user.employeeId || user.id || '';
  const myAppraisals = appraisals.filter(a => a.employeeId === empId);
  const myPIPs = pips.filter(p => p.employeeId === empId);
  const myComments = getCommentsFor(empId);
  const unreadComments = myComments.filter(c => !c.read);

  // ========== WORK PLAN UPDATE HANDLER ==========
  const handleUpdateWorkPlan = async (planId: string, updates: Partial<WorkPlan>) => {
    try {
      const updateData: any = { ...updates };
      if (updates.tasks && Array.isArray(updates.tasks)) {
        updateData.tasks = JSON.stringify(updates.tasks);
      }
      
      const response = await fetch(`/api/performance/workplans/${planId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });
      
      if (response.ok) {
        const updatedPlan = await response.json();
        const parsedPlan = parseWorkPlanTasks(updatedPlan);
        setWorkPlans(prev => prev.map(wp => wp.id === planId ? parsedPlan : wp));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error updating work plan:', error);
      return false;
    }
  };

  // ========== CREATE HANDLERS ==========
  const handleAddWorkPlan = async () => {
    if (!newWorkPlan.objective || !newWorkPlan.keyResultArea || !newWorkPlan.specificActivities || !newWorkPlan.expectedOutcomes || !newWorkPlan.performanceIndicators || !newWorkPlan.annualTargets || !newWorkPlan.startDate || !newWorkPlan.dueDate || !newWorkPlan.requiredResources) {
      showToast('Please complete all work plan fields', 'error');
      return;
    }
    if (new Date(newWorkPlan.dueDate) < new Date(newWorkPlan.startDate)) {
      showToast('Due Date must be on or after Start Date', 'error');
      return;
    }
    
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/performance/workplans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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
          linkedTargetId: newWorkPlan.linkedTargetId || '',
          quarter: 'Q2',
          year: new Date().getFullYear(),
          status: newWorkPlan.status,
          progress: 0,
        })
      });
      
      if (response.ok) {
        const savedWorkPlan = await response.json();
        const parsedPlan = parseWorkPlanTasks(savedWorkPlan);
        setWorkPlans(prev => [...prev, parsedPlan]);
        setNewWorkPlan({ objective: '', keyResultArea: '', specificActivities: '', expectedOutputs: '', expectedOutcomes: '', performanceIndicators: '', annualTargets: '', weight: '', startDate: '', dueDate: '', supervisor: '', requiredResources: '', linkedTargetId: '', status: 'Not Started', progress: 0 });
        setShowAddWorkPlan(false);
        showToast('Work plan created successfully!', 'success');
      } else {
        const error = await response.text();
        console.error('Error response:', error);
        showToast('Error creating work plan', 'error');
      }
    } catch (error) {
      console.error('Error saving work plan:', error);
      showToast('Error creating work plan', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddKPI = async () => {
    if (!newKPI.title || !newKPI.targetValue) {
      showToast('Please fill in KPI title and target value', 'error');
      return;
    }
    
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/performance/kpis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employeeId: employeeIdentifier,
          title: newKPI.title,
          description: newKPI.description,
          targetValue: newKPI.targetValue,
          measurementMethod: newKPI.measurementMethod,
          frequency: newKPI.frequency,
          targetDeadline: newKPI.targetDeadline,
          linkedGoalId: newKPI.linkedGoalId,
          weight: newKPI.weight ? parseInt(newKPI.weight) : 10,
          detailsJson: kpiDetails
        })
      });
      
      if (response.ok) {
        const savedKPI = await response.json();
        setKpis(prev => [...prev, savedKPI]);
        setKpiDetails({ 'Performance Status': 'Not Started' });
        setNewKPI({ title: '', description: '', targetValue: '', measurementMethod: '', frequency: 'Monthly', targetDeadline: '', weight: '', linkedGoalId: '' });
        setShowAddKPI(false);
        showToast('KPI saved successfully!', 'success');
      } else {
        showToast('Error saving KPI', 'error');
      }
    } catch (error) {
      console.error('Error saving KPI:', error);
      showToast('Error saving KPI', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // 🔥 FIXED: handleAddIPI with better error handling and validation
  const handleAddIPI = async () => {
    if (!newIPI.indicatorName || !newIPI.indicatorName.trim()) {
      showToast('Please enter an indicator name', 'error');
      return;
    }
    
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) {
      showToast('Employee ID not found', 'error');
      return;
    }
    
    let taskTitle = '';
    let workPlanId = newIPI.workPlanId;
    let workPlanTaskId = newIPI.workPlanTaskId;
    
    if (newIPI.workPlanTaskId) {
      const allTasks = workPlans.flatMap(wp => Array.isArray(wp.tasks) ? wp.tasks : []);
      const task = allTasks.find(t => t.id === newIPI.workPlanTaskId);
      taskTitle = task?.title || '';
      const parentPlan = workPlans.find(wp => Array.isArray(wp.tasks) && wp.tasks.some(t => t.id === newIPI.workPlanTaskId));
      workPlanId = parentPlan?.id || '';
    } else if (newIPI.workPlanId) {
      const plan = workPlans.find(wp => wp.id === newIPI.workPlanId);
      taskTitle = plan?.objective || '';
      workPlanTaskId = '';
    }
    
    setIsLoading(true);
    try {
      // 🔥 Make sure we're sending all required fields
      const ipiData = {
        employeeId: employeeIdentifier,
        workPlanId: workPlanId || '',
        workPlanTaskId: workPlanTaskId || '',
        indicatorName: newIPI.indicatorName.trim(),
        target: newIPI.target || '',
        measurementCriteria: newIPI.measurementCriteria || '',
        expectedPerformance: newIPI.expectedPerformance || '',
        taskTitle: taskTitle || '',
        progress: 0,
          current: '0',
          detailsJson: ipiDetails
      };
      
      console.log('📝 Creating IPI with data:', ipiData);
      
      const response = await fetch('/api/performance/ipis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ipiData)
      });
      
      if (response.ok) {
        const savedIPI = await response.json();
        setIpis(prev => [...prev, savedIPI]);
        setIpiDetails({ Status: 'Not Started' });
        setNewIPI({ workPlanTaskId: '', workPlanId: '', indicatorName: '', target: '', measurementCriteria: '', expectedPerformance: '' });
        setShowAddIPI(false);
        showToast('IPI saved successfully!', 'success');
      } else {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        showToast('Error saving IPI: ' + response.status, 'error');
      }
    } catch (error) {
      console.error('Error saving IPI:', error);
      showToast('Error saving IPI', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // 🔥 FIXED: handleAddQuarterly with better error handling
  const handleAddQuarterly = async () => {
    if (!newQuarterly.title || !newQuarterly.kpiMeasurement) {
      showToast('Please fill in title and KPI measurement', 'error');
      return;
    }
    
    const employeeIdentifier = user?.employeeId || user?.id;
    if (!employeeIdentifier) {
      showToast('Employee ID not found', 'error');
      return;
    }
    
    setIsLoading(true);
    try {
      const quarterlyData = {
        employeeId: employeeIdentifier,
        title: newQuarterly.title.trim(),
        quarter: newQuarterly.quarter,
        year: Number(newQuarterly.year) || new Date().getFullYear(),
        target: newQuarterly.kpiMeasurement.trim(),
        kpiMeasurement: newQuarterly.kpiMeasurement.trim(),
        expectedOutcome: newQuarterly.expectedOutcome || '',
        completionTimeline: newQuarterly.completionTimeline || '',
        weight: 0,
        linkedWorkPlanId: newQuarterly.linkedWorkPlanId || '',
        status: newQuarterly.status,
        progress: 0,
        detailsJson: quarterlyDetails
      };
      
      console.log('📝 Creating quarterly target with data:', quarterlyData);
      
      const response = await fetch('/api/performance/quarterly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quarterlyData)
      });
      
      if (response.ok) {
        const savedTarget = await response.json();
        setQuarterlyTargets(prev => [...prev, savedTarget]);
        setQuarterlyDetails({});
        setNewQuarterly({ quarter: 'Q1', year: '2026', title: '', kpiMeasurement: '', expectedOutcome: '', completionTimeline: '', linkedWorkPlanId: '', status: 'Not Started' });
        setShowAddQuarterly(false);
        showToast('Quarterly target saved successfully!', 'success');
      } else {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        showToast('Error saving quarterly target: ' + response.status, 'error');
      }
    } catch (error) {
      console.error('Error saving quarterly target:', error);
      showToast('Error saving quarterly target', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPIP = async () => {
    if (!newPIP.startDate || !newPIP.identifiedGap.trim()) { showToast('Enter the start date and identified performance gap', 'error'); return; }
    const employeeId = user?.employeeId || user?.id;
    if (!employeeId) { showToast('Intern ID not found', 'error'); return; }
    const days = Number.parseInt(newPIP.duration, 10) || 90;
    const endDate = new Date(`${newPIP.startDate}T00:00:00`);
    endDate.setDate(endDate.getDate() + days);
    const detailsJson = {
      'Identified Performance Gap': newPIP.identifiedGap,
      'Related Workplan Activity': newPIP.relatedActivity,
      'Related KPI/IPI': newPIP.relatedIndicator,
      'Expected Performance': newPIP.expectedPerformance,
      'Current Performance': newPIP.currentPerformance,
      'Root Cause': newPIP.rootCause,
      'Improvement Objectives': newPIP.improvementObjectives,
      'Corrective Actions': newPIP.correctiveActions,
      'Support/Training Required': newPIP.supportRequired,
      'Responsible Officer': newPIP.responsibleOfficer,
      'Review Date': newPIP.reviewDate,
    };
    try {
      const response = await fetch('/api/performance/pips', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId, triggerRating: 2.5, appraisalPeriod: 'Current review period', startDate: newPIP.startDate, endDate: endDate.toISOString().slice(0, 10), duration: newPIP.duration, improvementAreas: [newPIP.identifiedGap], actionPlan: newPIP.correctiveActions || newPIP.improvementObjectives, supervisor: supervisorName || 'Assigned HOD', detailsJson }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save PIP');
      setPips(items => [result, ...items]); setShowAddPIP(false); setNewPIP({ startDate: '', duration: '90 days', identifiedGap: '', relatedActivity: '', relatedIndicator: '', expectedPerformance: '', currentPerformance: '', rootCause: '', improvementObjectives: '', correctiveActions: '', supportRequired: '', responsibleOfficer: '', reviewDate: '' });
      showToast('PIP saved successfully', 'success');
    } catch (error) { showToast(error instanceof Error ? error.message : 'Could not save PIP', 'error'); }
  };

  const handleSave = (updated: Appraisal) => {
    setAppraisals(prev => prev.map(a => a.id === updated.id ? updated : a));
    setAssessingAppraisal(null);
    showToast('Self-assessment saved successfully!', 'success');
  };

  const statusColors: Record<string, string> = {
    'Pending Self-Assessment': 'bg-yellow-100 text-yellow-700',
    'Submitted': 'bg-blue-100 text-blue-700',
    'Pending HOD Approval': 'bg-amber-100 text-amber-700',
    'Approved by HOD': 'bg-purple-100 text-purple-700',
    'Completed': 'bg-green-100 text-green-700',
  };

  return (
    <InternLayout title="My Performance">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in">
          {toast}
        </div>
      )}

      {isLoading && !['individualTargets', 'quarterlyActivities', 'appraiseeEvaluation', 'workPlanReport', 'quarterlyReport', 'spasForm', 'pasArchived', 'guidelines'].includes(activeModule) && (
        <div className="fixed inset-0 bg-black/50 z-[200] flex items-center justify-center">
          <div className="bg-white rounded-xl p-6 flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm text-gray-700">Loading...</span>
          </div>
        </div>
      )}

      {!['individualTargets', 'quarterlyActivities', 'appraiseeEvaluation', 'workPlanReport', 'quarterlyReport', 'spasForm', 'pasArchived', 'guidelines'].includes(activeModule) && <PerformanceReviewFeedback />}

      {activeModule === 'workPlanReport' && <WorkPlanReportPanel />}
      {activeModule === 'planning' && <>
      {unreadComments.length > 0 && (
        <div className="mb-4 bg-purple-50 border border-purple-300 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 mb-2">
            <i className="ri-chat-3-line text-purple-600"></i>
            <p className="text-sm font-semibold text-purple-800">{unreadComments.length} new comment{unreadComments.length > 1 ? 's' : ''} from your supervisor</p>
          </div>
          <div className="space-y-2">
            {unreadComments.map(c => (
              <div key={c.id} className="bg-white rounded-lg px-3 py-2.5 border border-purple-200 flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">{c.itemType.toUpperCase()}</span>
                    <span className="text-xs font-medium text-gray-700">{c.itemTitle}</span>
                    <span className="text-xs text-gray-400">{formatDateOnly(c.createdAt)}</span>
                  </div>
                  <p className="text-xs text-gray-700">{c.comment}</p>
                  <p className="text-xs text-purple-500 mt-1">From: <strong>{c.commentBy}</strong></p>
                </div>
                <button onClick={() => markRead(c.id)} className="text-xs text-purple-600 cursor-pointer whitespace-nowrap flex items-center gap-1">
                  <i className="ri-check-line"></i> Mark read
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Work Plan Section */}
      <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="mb-4">
              <div className="text-center"><h3 className="font-bold text-gray-800">My Work Plan {new Date().getFullYear()}</h3><p className="text-xs text-gray-500 mt-0.5">Based on departmental targets set by your HOD</p></div>
              <button onClick={() => setShowAddWorkPlan(true)} className="mt-3 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>
                <i className="ri-add-line"></i> Add Work Plan
              </button>
            </div>

            {workPlans.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <i className="ri-file-list-line text-4xl mb-2 block"></i>
                <p>No work plans yet. Click "Add Work Plan" to create one.</p>
              </div>
            ) : (
              <OrderedPerformanceItems items={workPlans} getId={p => p.id} getTitle={p => p.objective || p.target || 'Work plan'} getSummary={p => p.specificActivities || p.keyResultArea} getStatus={p => p.status} getDate={p => p.startDate || p.dueDate} emptyMessage="No work plans yet." renderItem={plan => <WorkPlanCard key={plan.id} plan={plan} deptTargetTitle={DEPT_TARGETS.find(t => t.id === plan.linkedTargetId)?.title} onUpdate={async updatedPlan => { const success = await handleUpdateWorkPlan(updatedPlan.id, updatedPlan); if (success) setWorkPlans(prev => prev.map(wp => wp.id === updatedPlan.id ? updatedPlan : wp)); else showToast("Could not save work plan changes", "error"); return success; }} />} />
            )}
          </div>
        </div>

      {/* KPIs Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <h3 className="text-center font-bold text-gray-800">My Key Performance Indicators</h3>
            <button onClick={() => setShowAddKPI(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add KPI
            </button>
          </div>
          {kpis.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <i className="ri-bar-chart-line text-4xl mb-2 block"></i>
              <p>No KPIs yet. Click "Add KPI" to create one.</p>
            </div>
          ) : (
            <OrderedPerformanceItems items={kpis} getId={k => k.id} getTitle={k => k.title} getSummary={k => k.description} getStatus={k => { try { const details = typeof k.detailsJson === 'string' ? JSON.parse(k.detailsJson || '{}') : k.detailsJson || {}; return details['Performance Status'] || details.Status || 'Not Started'; } catch { return 'Not Started'; } }} getDate={k => k.targetDeadline} renderItem={(k, i) => (
                <KPIGauge 
                  key={k.id} 
                  kpi={k} 
                  index={i} 
                  onUpdate={async (updated) => {
                    const saved = await updateKpi(updated.id, updated);
                    if (saved) {
                      setKpis(prev => prev.map(kp => (kp.id === saved.id ? saved : kp)));
                      showToast('KPI updated successfully!', 'success');
                      return true;
                    } else {
                      showToast('Error updating KPI', 'error');
                      return false;
                    }
                  }}
                />
              )} />
          )}
        </div>

      {/* Quarterly Targets Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <h3 className="text-center font-bold text-gray-800">Quarterly Targets</h3>
            <button onClick={() => setShowAddQuarterly(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add Target
            </button>
          </div>
          {quarterlyTargets.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <i className="ri-calendar-line text-4xl mb-2 block"></i>
              <p>No quarterly targets yet. Click "Add Target" to create one.</p>
            </div>
          ) : (
            <OrderedPerformanceItems items={quarterlyTargets} getId={q => q.id} getTitle={q => q.title || 'Quarterly target'} getSummary={q => q.expectedOutcome || ''} getStatus={q => String(q.status || '')} getDate={q => `${q.year || ''}-0${String(q.quarter || 'Q1').slice(-1)}-01`} renderItem={(q, i) => (
                <QuarterlyTargetCard 
                  key={q.id} 
                  target={q} 
                  index={i} 
                  workPlanTitle={workPlans.find(w => w.id === q.linkedWorkPlanId)?.objective} 
                  onUpdate={async (updated) => {
                    const saved = await updateQuarterlyTarget(updated.id, updated);
                    if (saved) {
                      setQuarterlyTargets(prev => prev.map(qt => (qt.id === saved.id ? saved : qt)));
                      showToast('Quarterly target updated successfully!', 'success');
                      return true;
                    } else {
                      showToast('Error updating quarterly target', 'error');
                      return false;
                    }
                  }}
                />
              )} />
          )}
        </div>

      {/* IPIs Section */}
      <div className="space-y-4">
          <div className="mb-2 space-y-2">
            <div>
              <h3 className="text-center font-bold text-gray-800">My Individual Performance Indicators (IPIs)</h3>
              <p className="text-xs text-gray-500 mt-0.5">Linked to work plan activities for effectiveness measurement</p>
            </div>
            <button onClick={() => setShowAddIPI(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white" style={{ background: BRAND }}>
              <i className="ri-add-line"></i> Add IPI
            </button>
          </div>
          {ipis.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <i className="ri-line-chart-line text-4xl mb-2 block"></i>
              <p>No IPIs yet. Click "Add IPI" to create one.</p>
            </div>
          ) : (
            <OrderedPerformanceItems items={ipis} getId={ipi => ipi.id} getTitle={ipi => ipi.indicatorName || 'Individual indicator'} getSummary={ipi => ipi.expectedPerformance || ipi.measurementCriteria || ''} getStatus={ipi => { try { const details = typeof ipi.detailsJson === 'string' ? JSON.parse(ipi.detailsJson || '{}') : ipi.detailsJson || {}; return details.Status || `${ipi.progress || 0}% progress`; } catch { return `${ipi.progress || 0}% progress`; } }} renderItem={(ipi, i) => (
                <IPICard 
                  key={ipi.id} 
                  ipi={ipi} 
                  index={i} 
                  onUpdate={async (updated) => {
                    const saved = await updateIpi(updated.id, updated);
                    if (saved) {
                      setIpis(prev => prev.map(ip => (ip.id === saved.id ? saved : ip)));
                      showToast('IPI updated successfully!', 'success');
                      return true;
                    } else {
                      showToast('Error updating IPI', 'error');
                      return false;
                    }
                  }}
                />
              )} />
          )}
        </div>

      {(showAddWorkPlan || showAddKPI || showAddQuarterly || showAddIPI) && <section className="rounded-xl border border-purple-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-gray-900">{showAddWorkPlan ? 'New Work Plan' : showAddKPI ? 'New KPI' : showAddQuarterly ? 'New Quarterly Target' : 'New IPI'}</h3>
        <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
          {showAddWorkPlan && <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Linked departmental target<select value={newWorkPlan.linkedTargetId} onChange={e => setNewWorkPlan(p => ({ ...p, linkedTargetId: e.target.value }))} className="mt-1 w-full rounded-lg border p-2"><option value="">Select target</option>{DEPT_TARGETS.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>{([['objective','Organizational Objective'],['keyResultArea','Key Responsibility'],['specificActivities','Specific Activities'],['expectedOutcomes','Expected Outcomes'],['performanceIndicators','Performance Indicators'],['annualTargets','Annual Targets'],['startDate','Start Date'],['dueDate','Due Date'],['requiredResources','Required Resources']] as const).map(([key,label]) => <label key={key} className="text-sm">{label}{key === 'objective' ? <select required value={newWorkPlan.objective} onChange={e => setNewWorkPlan(p => ({ ...p, objective: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2"><option value="">Select an organizational objective</option>{organizationalObjectives.map(goal => <option key={goal.id} value={goal.title}>{goal.title}</option>)}</select> : key === 'startDate' || key === 'dueDate' ? <input type="date" value={newWorkPlan[key]} onChange={e => setNewWorkPlan(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" /> : <textarea rows={2} value={newWorkPlan[key]} onChange={e => setNewWorkPlan(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" />}</label>)}<label className="text-sm">Work plan status<select value={newWorkPlan.status} onChange={e => setNewWorkPlan(p => ({ ...p, status: e.target.value as typeof p.status }))} className="mt-1 w-full rounded-lg border p-2"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label><label className="text-sm">Supervisor<input readOnly value={supervisorName || newWorkPlan.supervisor || 'HOD not assigned'} className="mt-1 w-full rounded-lg border bg-gray-100 p-2" /></label></div>}
          {showAddKPI && <div className="grid gap-4 sm:grid-cols-2">{([['title','KPI Name'],['description','KPI Description'],['targetValue','Target Value'],['targetDeadline','Target Deadline']] as const).map(([key,label]) => <label key={key} className="text-sm">{label}{key === 'description' ? <textarea rows={2} value={newKPI[key]} onChange={e => setNewKPI(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" /> : <input type={key === 'targetDeadline' ? 'date' : 'text'} value={newKPI[key]} onChange={e => setNewKPI(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" />}</label>)}<div className="sm:col-span-2"><PerformanceDetailFields fields={['Actual Value','Achievement Percentage','Performance Status']} values={kpiDetails} onChange={updateDetails(setKpiDetails)} /></div></div>}
          {showAddQuarterly && <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Financial Year<input type="number" value={newQuarterly.year} onChange={e => setNewQuarterly(p => ({ ...p, year: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" /></label><label className="text-sm">Quarter<select value={newQuarterly.quarter} onChange={e => setNewQuarterly(p => ({ ...p, quarter: e.target.value }))} className="mt-1 w-full rounded-lg border p-2">{['Q1','Q2','Q3','Q4'].map(q => <option key={q}>{q}</option>)}</select></label><label className="text-sm sm:col-span-2">Linked Workplan Activity<select value={newQuarterly.linkedWorkPlanId} onChange={e => setNewQuarterly(p => ({ ...p, linkedWorkPlanId: e.target.value }))} className="mt-1 w-full rounded-lg border p-2"><option value="">Select activity</option>{workPlans.map(w => <option key={w.id} value={w.id}>{w.objective}</option>)}</select></label>{([['title','Quarterly Target'],['kpiMeasurement','Target Measurement'],['expectedOutcome','Expected Output'],['completionTimeline','Due Date']] as const).map(([key,label]) => <label key={key} className="text-sm">{label}{key === 'title' || key === 'expectedOutcome' ? <textarea rows={2} value={newQuarterly[key]} onChange={e => setNewQuarterly(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" /> : <input value={newQuarterly[key]} onChange={e => setNewQuarterly(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" />}</label>)}<label className="text-sm">Status<select value={newQuarterly.status} onChange={e => setNewQuarterly(p => ({ ...p, status: e.target.value as typeof p.status }))} className="mt-1 w-full rounded-lg border p-2"><option>Not Started</option><option>In Progress</option><option>Completed</option></select></label></div>}
          {showAddIPI && <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm">Linked Workplan Activity<select value={newIPI.workPlanId} onChange={e => setNewIPI(p => ({ ...p, workPlanId: e.target.value }))} className="mt-1 w-full rounded-lg border p-2"><option value="">Select activity</option>{workPlans.map(w => <option key={w.id} value={w.id}>{w.objective}</option>)}</select></label>{([['indicatorName','Indicator Name'],['target','Annual Target'],['measurementCriteria','Measurement Criteria'],['expectedPerformance','Indicator Description']] as const).map(([key,label]) => <label key={key} className="text-sm">{label}<input value={newIPI[key]} onChange={e => setNewIPI(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border p-2" /></label>)}<div className="sm:col-span-2"><PerformanceDetailFields fields={['Status','Quarterly Target','Verification Method']} values={ipiDetails} onChange={updateDetails(setIpiDetails)} /></div></div>}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2"><button onClick={() => { setShowAddWorkPlan(false); setShowAddKPI(false); setShowAddQuarterly(false); setShowAddIPI(false); }} className="rounded-lg border px-4 py-2 text-sm">Cancel</button><button onClick={() => { if (showAddWorkPlan) void handleAddWorkPlan(); else if (showAddKPI) void handleAddKPI(); else if (showAddQuarterly) void handleAddQuarterly(); else void handleAddIPI(); }} className="rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{ background: BRAND }}>Save</button></div>
      </section>}

      <section className="mt-6 rounded-xl border border-gray-100 bg-white p-5">
        <div className="mb-2 text-center"><h3 className="font-semibold text-gray-900">Performance Improvement Plan</h3><p className="mt-1 text-sm text-gray-500">PIPs are initiated by your HOD after a low appraisal rating or an explicit request. You can view and update plans assigned to you below.</p></div>
        {false && showAddPIP && <div className="mt-4 max-h-[75vh] space-y-4 overflow-y-auto rounded-lg border bg-gray-50 p-4"><div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-gray-700">Start date *<input type="date" value={newPIP.startDate} onChange={e => setNewPIP(p => ({ ...p, startDate: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" /></label>
          <label className="text-sm font-medium text-gray-700">Duration<select value={newPIP.duration} onChange={e => setNewPIP(p => ({ ...p, duration: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2"><option>30 days</option><option>60 days</option><option>90 days</option></select></label>
          {([['identifiedGap','Identified Performance Gap'],['relatedActivity','Related Workplan Activity'],['relatedIndicator','Related KPI/IPI'],['expectedPerformance','Expected Performance'],['currentPerformance','Current Performance'],['rootCause','Root Cause'],['improvementObjectives','Improvement Objectives'],['correctiveActions','Corrective Actions'],['supportRequired','Support/Training Required'],['responsibleOfficer','Responsible Officer'],['reviewDate','Review Date']] as const).map(([key,label]) => <label key={key} className="text-sm font-medium text-gray-700">{label}{key === 'reviewDate' ? <input type="date" value={newPIP[key]} onChange={e => setNewPIP(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" /> : <textarea rows={2} value={newPIP[key]} onChange={e => setNewPIP(p => ({ ...p, [key]: e.target.value }))} className="mt-1 w-full rounded-lg border bg-white p-2" />}</label>)}
        </div><div className="flex justify-end gap-2"><button onClick={() => setShowAddPIP(false)} className="rounded-lg border bg-white px-4 py-2 text-sm">Cancel</button><button onClick={() => void handleAddPIP()} className="rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{ background: BRAND }}>Save PIP</button></div></div>}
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
      {activeModule === 'appraisals' && <section className="mt-6 space-y-4"><div><h3 className="text-center text-lg font-semibold text-gray-900">Performance Appraisals &amp; Recommendations</h3><p className="mt-1 text-center text-sm text-gray-500">View and download your HOD evaluation and final appraisal records.</p></div><InternAppraisalRecords audience="intern" /></section>}

      {assessingAppraisal && (
        <SelfAssessmentForm appraisal={assessingAppraisal} onSave={handleSave} onClose={() => setAssessingAppraisal(null)} />
      )}
      
      {viewAppraisal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between" style={{ background: BRAND }}>
              <h2 className="text-white font-bold">Appraisal Details</h2>
              <button onClick={() => setViewAppraisal(null)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <i className="ri-close-line text-white text-xl"></i>
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <p className="text-gray-500">Appraisal details will be shown here.</p>
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setViewAppraisal(null)} className="w-full py-3 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer">Close</button>
            </div>
          </div>
        </div>
      )}
    </InternLayout>
  );
}
