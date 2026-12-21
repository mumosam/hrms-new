'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import HODLayout from '../../../components/HODLayout';
import { useAuth } from '../../../lib/authContext';
import DeptTargetCard from './DeptTargetCard';
import StaffReviewModal from './StaffReviewModal';
import { usePerformanceStore } from '../../../lib/performanceStore';
import { motion } from 'framer-motion';
import HODStaffPerformance from '../../../components/HODStaffPerformance';
import SupervisorEvaluationPanel from '../../../components/SupervisorEvaluationPanel';
import PasGuidelinesFrame from '../../../components/PasGuidelinesFrame';
import HODMyPerformance from '../../../components/HODMyPerformance';
import WorkPlanReportPanel from '../../../components/WorkPlanReportPanel';
import QuarterlyReportPanel from '../../../components/QuarterlyReportPanel';
import SpasFormPanel from '../../../components/SpasFormPanel';
import ArchivedPasFormPanel from '../../../components/ArchivedPasFormPanel';
import IndividualTargetsPanel from '../../../components/IndividualTargetsPanel';
import QuarterlyActivitiesPanel from '../../../components/QuarterlyActivitiesPanel';
import AppraiseeEvaluationPanel from '../../../components/AppraiseeEvaluationPanel';

const BRAND = '#B22698';

export interface DeptTarget {
  id: string;
  title: string;
  description: string;
  quarter: string;
  expectedOutcomes: string;
  deadline: string;
  priority: 'High' | 'Medium' | 'Low';
  measurableObjectives: string;
  progress: number;
  status: 'Pending' | 'Ongoing' | 'Completed' | 'Delayed';
}

export interface WorkPlan {
  id: string;
  employee: string;
  employeeId: string;
  objective: string;
  target: string;
  progress: number;
  dueDate: string;
  status: 'Not Started' | 'In Progress' | 'Completed';
  linkedTargetId: string;
}

export interface IPIType {
  id: string;
  workPlanId: string;
  employeeId: string;
  indicator: string;
  baseline: string;
  target: string;
  current: string;
  unit: string;
  progress: number;
}

const UWEZO_OBJECTIVES = [
  { id: 'OBJ1', title: 'To promote sustainable enterprises for generation of gainful self employment for the Youth, Women and Persons With Disability' },
  { id: 'OBJ2', title: 'To Automate the Fund\'s processes (digitalization of the Fund\'s processes)' },
];

export default function HODPerformancePage() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { addDeptTarget: saveToStore, updateDeptTarget: updateInStore, kpis: storeKPIsAll, quarterlyTargets: storeQTAll, pips: storePIPsAll, addComment: storeAddComment } = usePerformanceStore();

  const [activeTab, setActiveTab] = useState<'targets' | 'my' | 'staff' | 'workplans' | 'ipis' | 'kpis' | 'quarterly' | 'pip' | 'review'>('targets');
  const [activeMain, setActiveMain] = useState<'hod' | 'department' | 'appraisals'>('department');
  const [activeSubTab, setActiveSubTab] = useState('Departmental Targets');
  useEffect(() => {
    const section = searchParams.get('section');
    const nextMain = section === 'appraisals' ? 'appraisals' : 'hod';
    setActiveMain(nextMain);
    const viewAliases: Record<string, string> = { 'My Performance Targets': 'Individual Targets', 'My Performance Reports': 'Quarterly Activities', 'My Performance': 'Appraisee Evaluation', 'HOD Workplan': 'Work Plan', 'Quarterly Targets': 'Quarterly Activities' };
    const requestedView = viewAliases[searchParams.get('view') || ''] || searchParams.get('view');
    const validViews = SUBTABS[nextMain];
    setActiveSubTab(requestedView && validViews.includes(requestedView) ? requestedView : nextMain === 'appraisals' ? 'Pending Appraisals' : 'Individual Targets');
  }, [searchParams]);
  const [quarterFilter, setQuarterFilter] = useState('All');
  const [showAddTarget, setShowAddTarget] = useState(false);
  const [showAddWorkPlan, setShowAddWorkPlan] = useState(false);
  const [showAddIPI, setShowAddIPI] = useState(false);
  const [toast, setToast] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);

  // 🔥 State for department targets - fetched from API
  const [deptTargets, setDeptTargets] = useState<DeptTarget[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);

  // 🔥 State for work plans - fetched from API
  const [workPlans, setWorkPlans] = useState<WorkPlan[]>([]);

  // 🔥 State for IPIs - fetched from API
  const [ipis, setIpis] = useState<IPIType[]>([]);

  // 🔥 State for KPIs - fetched from API (store already has this)
  const [deptKPIs, setDeptKPIs] = useState<any[]>([]);

  // 🔥 State for Quarterly Targets - fetched from API (store already has this)
  const [deptQuarterly, setDeptQuarterly] = useState<any[]>([]);

  // 🔥 State for PIPs - fetched from API (store already has this)
  const [deptPIPs, setDeptPIPs] = useState<any[]>([]);

  const [newTarget, setNewTarget] = useState<Partial<DeptTarget>>({
    title: '', description: '', quarter: 'Q1', expectedOutcomes: '', deadline: '', priority: 'Medium', measurableObjectives: '',
  });
  const [newWorkPlan, setNewWorkPlan] = useState({ employee: '', objective: '', target: '', dueDate: '', linkedTargetId: '' });
  const [newIPI, setNewIPI] = useState({ workPlanId: '', indicator: '', baseline: '', target: '', current: '', unit: '' });

  const [reviewModal, setReviewModal] = useState<{ employee: string; item: string; type: string } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [reviewToast, setReviewToast] = useState('');
  const [staffReviewModal, setStaffReviewModal] = useState<{ id: string; name: string; role: string; dept: string } | null>(null);

  const [commentModal, setCommentModal] = useState<{ itemId: string; itemType: string; itemTitle: string; employeeId: string; employeeName: string } | null>(null);
  const [commentText, setCommentText] = useState('');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500); };

  // 🔥 Helper function to safely get employee name and initials
  const getEmployeeDisplay = (employee: string | undefined | null, employeeId?: string) => {
    const name = employee || employeeId || 'Unknown Employee';
    const initials = name.split(' ').map((n: string) => n?.[0] || '?').join('').slice(0, 2).toUpperCase();
    return { name, initials };
  };

  // 🔥 Fetch employees from API
  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees');
      if (response.ok) {
        const data = await response.json();
        setEmployees(data);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  // 🔥 Fetch department targets from API
  const fetchDeptTargets = async () => {
    if (!user?.dept) return;
    try {
      const response = await fetch(`/api/performance/department-targets?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setDeptTargets(data);
        console.log('📊 Fetched department targets:', data.length);
      }
    } catch (error) {
      console.error('Error fetching department targets:', error);
    }
  };

  // 🔥 Fetch work plans from API
  const fetchWorkPlans = async () => {
    try {
      const response = await fetch(`/api/performance/workplans?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setWorkPlans(data);
        console.log('📊 Fetched work plans:', data.length);
      }
    } catch (error) {
      console.error('Error fetching work plans:', error);
    }
  };

  // 🔥 Fetch IPIs from API
  const fetchIPIs = async () => {
    try {
      const response = await fetch(`/api/performance/ipis?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setIpis(data);
        console.log('📊 Fetched IPIs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching IPIs:', error);
    }
  };

  // 🔥 Fetch KPIs from API
  const fetchKPIs = async () => {
    try {
      const response = await fetch(`/api/performance/kpis?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setDeptKPIs(data);
        console.log('📊 Fetched KPIs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching KPIs:', error);
    }
  };

  // 🔥 Fetch Quarterly Targets from API
  const fetchQuarterlyTargets = async () => {
    try {
      const response = await fetch(`/api/performance/quarterly?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setDeptQuarterly(data);
        console.log('📊 Fetched quarterly targets:', data.length);
      }
    } catch (error) {
      console.error('Error fetching quarterly targets:', error);
    }
  };

  // 🔥 Fetch PIPs from API
  const fetchPIPs = async () => {
    try {
      const response = await fetch(`/api/performance/pips?dept=${encodeURIComponent(user?.dept || '')}`);
      if (response.ok) {
        const data = await response.json();
        setDeptPIPs(data);
        console.log('📊 Fetched PIPs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching PIPs:', error);
    }
  };

  // 🔥 Fetch all data
  const fetchAllData = async () => {
    setIsDataLoading(true);
    try {
      await Promise.all([
        fetchDeptTargets(),
        fetchWorkPlans(),
        fetchIPIs(),
        fetchKPIs(),
        fetchQuarterlyTargets(),
        fetchPIPs(),
        fetchEmployees(),
      ]);
      console.log('✅ All HOD performance data fetched successfully');
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsDataLoading(false);
    }
  };

  // 🔥 Fetch department targets from API on mount and when user changes
  useEffect(() => {
    if (user?.dept) {
      fetchAllData();
    }
  }, [user?.dept]);

  if (!user) return null;

  // 🔥 Get department staff from employees list
  const deptStaff = employees
    .filter(e => e.dept === user?.dept)
    .map(e => e.fullName || e.name || e.employeeNumber)
    .filter(Boolean);

  // 🔥 Save department target to API
  const handleAddTarget = async () => {
    if (!newTarget.title || !newTarget.description || !newTarget.deadline) {
      showToast('Please fill in all required fields.');
      return;
    }

    setIsLoading(true);
    const t: DeptTarget = {
      id: `DT${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      title: newTarget.title || '',
      description: newTarget.description || '',
      quarter: (newTarget.quarter as any) || 'Q1',
      expectedOutcomes: newTarget.expectedOutcomes || '',
      deadline: newTarget.deadline || '',
      priority: (newTarget.priority as any) || 'Medium',
      measurableObjectives: newTarget.measurableObjectives || '',
      progress: 0,
      status: 'Pending',
    };

    try {
      const response = await fetch('/api/performance/department-targets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...t,
          dept: user?.dept || '',
          createdBy: user?.name || 'HOD',
          employeeId: user?.employeeId || user?.id || '',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save target');
      }

      const savedTarget = await response.json();
      console.log('✅ Department target saved:', savedTarget);

      setDeptTargets(prev => [...prev, savedTarget]);
      
      saveToStore({
        dept: user?.dept || 'General',
        title: t.title,
        description: t.description,
        quarter: t.quarter,
        expectedOutcomes: t.expectedOutcomes,
        deadline: t.deadline,
        priority: t.priority,
        measurableObjectives: t.measurableObjectives,
        progress: 0,
        status: 'Pending',
      });

      setNewTarget({ title: '', description: '', quarter: 'Q1', expectedOutcomes: '', deadline: '', priority: 'Medium', measurableObjectives: '' });
      setShowAddTarget(false);
      showToast('✅ Departmental target added and shared with your staff.');
    } catch (error) {
      console.error('Error saving target:', error);
      showToast('❌ Failed to save target. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // 🔥 FIXED: Update department target via API with proper store call
  const handleUpdateTarget = async (updated: DeptTarget) => {
    try {
      const response = await fetch('/api/performance/department-targets', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updated),
      });

      if (!response.ok) {
        throw new Error('Failed to update target');
      }

      const savedTarget = await response.json();
      console.log('✅ Department target updated:', savedTarget);
      
      setDeptTargets(prev => prev.map(x => x.id === updated.id ? savedTarget : x));
      
      updateInStore(updated.id, {
        title: updated.title,
        description: updated.description,
        quarter: updated.quarter,
        expectedOutcomes: updated.expectedOutcomes,
        deadline: updated.deadline,
        priority: updated.priority,
        measurableObjectives: updated.measurableObjectives,
        progress: updated.progress,
        status: updated.status,
      });
      
      showToast('✅ Target updated successfully!');
    } catch (error) {
      console.error('Error updating target:', error);
      showToast('❌ Failed to update target. Please try again.');
    }
  };

  const handleAddWorkPlan = () => {
    if (!newWorkPlan.objective || !newWorkPlan.employee) return;
    setWorkPlans(prev => [...prev, {
      id: `WP${prev.length + 1}`,
      employee: newWorkPlan.employee,
      employeeId: '',
      objective: newWorkPlan.objective,
      target: newWorkPlan.target,
      progress: 0,
      dueDate: newWorkPlan.dueDate,
      status: 'Not Started',
      linkedTargetId: newWorkPlan.linkedTargetId,
    }]);
    setNewWorkPlan({ employee: '', objective: '', target: '', dueDate: '', linkedTargetId: '' });
    setShowAddWorkPlan(false);
    showToast('Work plan added successfully.');
  };

  const handleAddIPI = () => {
    if (!newIPI.indicator || !newIPI.workPlanId) return;
    setIpis(prev => [...prev, {
      id: `IPI${prev.length + 1}`,
      workPlanId: newIPI.workPlanId,
      employeeId: '',
      indicator: newIPI.indicator,
      baseline: newIPI.baseline,
      target: newIPI.target,
      current: newIPI.current,
      unit: newIPI.unit,
      progress: 0,
    }]);
    setNewIPI({ workPlanId: '', indicator: '', baseline: '', target: '', current: '', unit: '' });
    setShowAddIPI(false);
    showToast('IPI added successfully.');
  };

  const deptKPIsFromStore = storeKPIsAll.filter(k => k.department === (user?.dept || ''));
  const deptQTFromStore = storeQTAll.filter(q => q.department === (user?.dept || ''));
  const deptPIPsFromStore = storePIPsAll.filter(p => p.department === (user?.dept || ''));

  const handleSubmitComment = () => {
    if (!commentModal || !commentText.trim()) return;
    storeAddComment({
      employeeId: commentModal.employeeId,
      itemType: commentModal.itemType as any,
      itemId: commentModal.itemId,
      itemTitle: commentModal.itemTitle,
      commentBy: user.name || 'HOD',
      commentByRole: 'HOD',
      comment: commentText,
    });
    setCommentModal(null);
    setCommentText('');
    showToast('Comment sent to ' + commentModal.employeeName);
  };

  const SUBTABS: Record<typeof activeMain, string[]> = {
    hod: ['Individual Targets', 'Quarterly Activities', 'Appraisee Evaluation', 'Work Plan', 'Quarterly Report', 'SPAS Form', 'PAS Form - Archived', 'PAS Guidelines'],
    department: ['Departmental Targets', 'Pre-Work Submissions', 'Post-Work Submissions'],
    appraisals: ['Pending Appraisals', 'Employee Appraisals', 'Intern Appraisals', 'HOD Performance Assessments', 'Recommendations', 'Submitted to HR / Approval Status', 'Appraisal History'],
  };

  const quarters = ['All', 'Q1', 'Q2', 'Q3', 'Q4'];

  const filteredTargets = quarterFilter === 'All' ? deptTargets : deptTargets.filter(t => t.quarter === quarterFilter);

  if (isDataLoading) {
    return (
      <HODLayout title="Performance Management">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-500">Loading performance data...</p>
          </div>
        </div>
      </HODLayout>
    );
  }

  return (
    <HODLayout title="Performance Management">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2" style={{ background: BRAND }}>
          <i className="ri-checkbox-circle-line"></i>
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      <div className="space-y-5">
        {false && <div>
          <h2 className="text-lg font-bold text-gray-800">{user?.dept} Department — Performance</h2>
          <p className="text-sm text-gray-500">Set targets, review work plans, and track individual performance indicators</p>
        </div>}

        {false && <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {[
            { label: 'Department Targets', value: deptTargets.length, icon: 'ri-flag-line', color: '#B22698' },
            { label: 'Work Plans', value: workPlans.length, icon: 'ri-file-list-3-line', color: '#2563eb' },
            { label: 'Active IPIs', value: ipis.length, icon: 'ri-line-chart-line', color: '#059669' },
            { label: 'Avg Progress', value: `${Math.round(deptTargets.reduce((s, t) => s + t.progress, 0) / (deptTargets.length || 1))}%`, icon: 'ri-bar-chart-line', color: '#d97706' },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ scale: 1.02, y: -4, boxShadow: '0 12px 40px rgba(178, 38, 152, 0.08)' }}
              whileTap={{ scale: 0.98 }}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: s.color + '15' }}>
                <i className={`${s.icon} text-lg`} style={{ color: s.color }}></i>
              </div>
              <p className="text-2xl font-bold text-gray-800">{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>}

        <div className="bg-white">
          {false && <div className="flex flex-wrap gap-2 border-b border-gray-100 px-4 py-3">
            {SUBTABS[activeMain].map(subtab => <button key={subtab} onClick={() => setActiveSubTab(subtab)} className={`rounded-lg px-3 py-2 text-sm font-medium transition ${activeSubTab === subtab ? 'bg-purple-50 text-purple-800' : 'text-gray-600 hover:bg-gray-50'}`}>{subtab}</button>)}
          </div>}

          <div className="p-5">
            {activeMain === 'hod' && activeSubTab === 'PAS Guidelines' && <PasGuidelinesFrame />}
            {activeMain === 'hod' && ['Work Plan', 'HOD Workplan'].includes(activeSubTab) && <WorkPlanReportPanel />}
            {activeMain === 'hod' && ['Individual Targets', 'My Performance Targets'].includes(activeSubTab) && <IndividualTargetsPanel />}
            {activeMain === 'hod' && ['Quarterly Activities', 'Quarterly Targets', 'My Performance Reports'].includes(activeSubTab) && <QuarterlyActivitiesPanel />}
            {activeMain === 'hod' && ['Appraisee Evaluation', 'My Performance'].includes(activeSubTab) && <AppraiseeEvaluationPanel />}
            {activeMain === 'hod' && activeSubTab === 'Quarterly Report' && <QuarterlyReportPanel />}
            {activeMain === 'hod' && activeSubTab === 'SPAS Form' && <SpasFormPanel />}
            {activeMain === 'hod' && activeSubTab === 'PAS Form - Archived' && <ArchivedPasFormPanel />}
            {activeMain === 'department' && activeSubTab === 'Pre-Work Submissions' && <HODStaffPerformance mode="prework" />}
            {activeMain === 'department' && activeSubTab === 'Post-Work Submissions' && <HODStaffPerformance mode="postwork" />}
            {activeMain === 'appraisals' && <SupervisorEvaluationPanel />}
            {false && activeTab === 'my' && <HODMyPerformance />}
            {false && activeTab === 'staff' && <HODStaffPerformance />}

            {false && activeTab === 'workplans' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Staff Work Plans</h3>
                    <p className="text-xs text-gray-500 mt-0.5">Work plans created by staff based on departmental targets</p>
                  </div>
                  <button onClick={() => setShowAddWorkPlan(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
                    style={{ background: BRAND }}>
                    <i className="ri-add-line"></i> Add Work Plan
                  </button>
                </div>

                {showAddWorkPlan && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                    <h4 className="font-semibold text-gray-700 text-sm mb-3">New Work Plan</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Employee</label>
                        <select value={newWorkPlan.employee} onChange={e => setNewWorkPlan(p => ({ ...p, employee: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8">
                          <option value="">Select employee...</option>
                          {deptStaff.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Linked Departmental Target</label>
                        <select value={newWorkPlan.linkedTargetId} onChange={e => setNewWorkPlan(p => ({ ...p, linkedTargetId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8">
                          <option value="">Select target...</option>
                          {deptTargets.map(t => <option key={t.id} value={t.id}>{t.title.slice(0, 50)}...</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Objective</label>
                        <input value={newWorkPlan.objective} onChange={e => setNewWorkPlan(p => ({ ...p, objective: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="Work plan objective" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Target</label>
                        <input value={newWorkPlan.target} onChange={e => setNewWorkPlan(p => ({ ...p, target: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="Measurable target" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Due Date</label>
                        <input type="date" value={newWorkPlan.dueDate} onChange={e => setNewWorkPlan(p => ({ ...p, dueDate: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" />
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => setShowAddWorkPlan(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                      <button onClick={handleAddWorkPlan} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save Work Plan</button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Objective</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Target</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Due Date</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Progress</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workPlans.map(wp => {
                        const { name, initials } = getEmployeeDisplay(wp.employee, wp.employeeId);
                        return (
                          <motion.tr key={wp.id} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="border-b border-gray-50 hover:bg-gray-50/50">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0" style={{ background: BRAND }}>
                                  {initials}
                                </div>
                                <span className="font-medium text-gray-800">{name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-gray-700">{wp.objective}</td>
                            <td className="px-4 py-3 text-gray-600">{wp.target}</td>
                            <td className="px-4 py-3 text-xs text-gray-500">{wp.dueDate}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-gray-100 rounded-full h-2 w-24">
                                  <div className="h-2 rounded-full" style={{ width: `${wp.progress}%`, background: BRAND }}></div>
                                </div>
                                <span className="text-xs font-bold text-gray-700">{wp.progress}%</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${wp.status === 'Completed' ? 'bg-green-100 text-green-700' : wp.status === 'In Progress' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                                {wp.status}
                              </span>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {false && activeTab === 'ipis' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Individual Performance Indicators (IPIs)</h3>
                    <p className="text-xs text-gray-500 mt-0.5">IPIs linked to work plans for effectiveness measurement</p>
                  </div>
                  <button onClick={() => setShowAddIPI(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap"
                    style={{ background: BRAND }}>
                    <i className="ri-add-line"></i> Add IPI
                  </button>
                </div>

                {showAddIPI && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4">
                    <h4 className="font-semibold text-gray-700 text-sm mb-3">New IPI</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Linked Work Plan</label>
                        <select value={newIPI.workPlanId} onChange={e => setNewIPI(p => ({ ...p, workPlanId: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8">
                          <option value="">Select work plan...</option>
                          {workPlans.map(w => {
                            const { name } = getEmployeeDisplay(w.employee, w.employeeId);
                            return <option key={w.id} value={w.id}>{name}: {w.objective.slice(0, 40)}...</option>;
                          })}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Indicator</label>
                        <input value={newIPI.indicator} onChange={e => setNewIPI(p => ({ ...p, indicator: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. Response time, accuracy rate" />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs font-medium text-gray-600 block mb-1">Baseline</label>
                          <input value={newIPI.baseline} onChange={e => setNewIPI(p => ({ ...p, baseline: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. 50%" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-600 block mb-1">Target</label>
                          <input value={newIPI.target} onChange={e => setNewIPI(p => ({ ...p, target: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. 90%" />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-gray-600 block mb-1">Current</label>
                          <input value={newIPI.current} onChange={e => setNewIPI(p => ({ ...p, current: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. 75%" />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-600 block mb-1">Unit</label>
                        <input value={newIPI.unit} onChange={e => setNewIPI(p => ({ ...p, unit: e.target.value }))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none" placeholder="e.g. %, hours, count" />
                      </div>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => setShowAddIPI(false)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
                      <button onClick={handleAddIPI} className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer whitespace-nowrap" style={{ background: BRAND }}>Save IPI</button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Work Plan</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Indicator</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Baseline</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Target</th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Current</th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Progress</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ipis.map(ipi => {
                        const wp = workPlans.find(w => w.id === ipi.workPlanId);
                        const { name, initials } = getEmployeeDisplay(wp?.employee, wp?.employeeId);
                        return (
                          <motion.tr key={ipi.id} initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} className="border-b border-gray-50 hover:bg-gray-50/50">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: BRAND }}>
                                  {initials}
                                </div>
                                <span className="font-medium text-gray-800 text-sm">{name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-xs font-medium text-gray-700">{wp?.objective || ipi.workPlanId}</p>
                            </td>
                            <td className="px-4 py-3 font-medium text-gray-800">{ipi.indicator}</td>
                            <td className="px-4 py-3 text-center text-gray-500">{ipi.baseline}</td>
                            <td className="px-4 py-3 text-center font-semibold text-gray-700">{ipi.target}</td>
                            <td className="px-4 py-3 text-center font-bold" style={{ color: BRAND }}>{ipi.current}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="flex-1 bg-gray-100 rounded-full h-2 w-24">
                                  <div className="h-2 rounded-full" style={{ width: `${ipi.progress}%`, background: BRAND }}></div>
                                </div>
                                <span className="text-xs font-bold text-gray-700">{ipi.progress}%</span>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {false && activeTab === 'kpis' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Staff KPIs — {user?.dept}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">Key Performance Indicators for all staff in your department</p>
                  </div>
                </div>
                {deptKPIs.length === 0 && deptKPIsFromStore.length === 0 ? (
                  <div className="text-center py-12 text-gray-400"><i className="ri-bar-chart-line text-5xl block mb-3"></i><p>No KPIs found for your department</p></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Staff</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">KPI</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Target</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Current</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Progress</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Comment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(deptKPIs.length > 0 ? deptKPIs : deptKPIsFromStore).map(k => {
                          const { name, initials } = getEmployeeDisplay(k.employee, k.employeeId);
                          return (
                            <tr key={k.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: BRAND }}>
                                    {initials}
                                  </div>
                                  <div><p className="font-medium text-gray-800 text-sm">{name}</p><p className="text-xs text-gray-400">{k.employeeType}</p></div>
                                </div>
                              </td>
                              <td className="px-4 py-3"><p className="font-medium text-gray-800">{k.kpiName}</p><p className="text-xs text-gray-400">{k.description}</p></td>
                              <td className="px-4 py-3 text-sm text-gray-600">{k.target} {k.unit}</td>
                              <td className="px-4 py-3 text-sm font-semibold" style={{ color: BRAND }}>{k.current} {k.unit}</td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 bg-gray-100 rounded-full h-2 w-20"><div className="h-2 rounded-full" style={{ width: `${k.progress}%`, background: BRAND }}></div></div>
                                  <span className="text-xs font-bold text-gray-700">{k.progress}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${k.status === 'Completed' ? 'bg-green-100 text-green-700' : k.status === 'Active' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}`}>{k.status}</span></td>
                              <td className="px-4 py-3 text-right">
                                <button onClick={() => setCommentModal({ itemId: k.id, itemType: 'kpi', itemTitle: k.kpiName, employeeId: k.employeeId, employeeName: name })}
                                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ml-auto"
                                  style={{ background: BRAND + '15', color: BRAND }}>
                                  <i className="ri-chat-3-line"></i> Comment
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {false && activeTab === 'quarterly' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Staff Quarterly Targets — {user?.dept}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">Quarterly targets for all staff in your department</p>
                  </div>
                </div>
                {deptQuarterly.length === 0 && deptQTFromStore.length === 0 ? (
                  <div className="text-center py-12 text-gray-400"><i className="ri-calendar-check-line text-5xl block mb-3"></i><p>No quarterly targets found</p></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Staff</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Quarter</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Target</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Progress</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Comment</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(deptQuarterly.length > 0 ? deptQuarterly : deptQTFromStore).map(q => {
                          const { name, initials } = getEmployeeDisplay(q.employee, q.employeeId);
                          return (
                            <tr key={q.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: BRAND }}>
                                    {initials}
                                  </div>
                                  <p className="font-medium text-gray-800 text-sm">{name}</p>
                                </div>
                              </td>
                              <td className="px-4 py-3"><span className="text-xs font-bold px-2 py-1 rounded-full bg-purple-100 text-purple-700">{q.quarter}</span></td>
                              <td className="px-4 py-3"><p className="font-medium text-gray-800">{q.title}</p><p className="text-xs text-gray-400">{q.description}</p></td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="flex-1 bg-gray-100 rounded-full h-2 w-20"><div className="h-2 rounded-full" style={{ width: `${q.progress}%`, background: BRAND }}></div></div>
                                  <span className="text-xs font-bold text-gray-700">{q.progress}%</span>
                                </div>
                              </td>
                              <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${q.status === 'Completed' ? 'bg-green-100 text-green-700' : q.status === 'In Progress' ? 'bg-blue-100 text-blue-700' : q.status === 'Delayed' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>{q.status}</span></td>
                              <td className="px-4 py-3 text-right">
                                <button onClick={() => setCommentModal({ itemId: q.id, itemType: 'quarterly', itemTitle: q.title, employeeId: q.employeeId, employeeName: name })}
                                  className="flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ml-auto"
                                  style={{ background: BRAND + '15', color: BRAND }}>
                                  <i className="ri-chat-3-line"></i> Comment
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {false && activeTab === 'pip' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Performance Improvement Plans — {user?.dept}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">PIPs for staff in your department</p>
                  </div>
                </div>
                {deptPIPs.length === 0 && deptPIPsFromStore.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <div className="w-16 h-16 flex items-center justify-center mx-auto mb-3 rounded-2xl bg-green-50"><i className="ri-checkbox-circle-line text-3xl text-green-500"></i></div>
                    <p className="font-medium text-gray-500">No Active PIPs</p>
                    <p className="text-sm mt-1">No staff in your department currently have an active PIP.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(deptPIPs.length > 0 ? deptPIPs : deptPIPsFromStore).map(pip => {
                      const { name, initials } = getEmployeeDisplay(pip.employee, pip.employeeId);
                      return (
                        <div key={pip.id} className="bg-white border border-red-200 rounded-xl p-4 shadow-sm">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: BRAND }}>
                                  {initials}
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-800">{name}</p>
                                  <p className="text-xs text-gray-500">{pip.role} · {pip.employeeType}</p>
                                </div>
                              </div>
                              <p className="text-sm font-medium text-gray-700 mt-2">{pip.title}</p>
                              <p className="text-xs text-gray-500">{pip.description}</p>
                              <div className="flex gap-3 mt-2 text-xs text-gray-500">
                                <span>Start: {pip.startDate}</span>
                                <span>End: {pip.endDate}</span>
                              </div>
                            </div>
                            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${pip.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{pip.status}</span>
                          </div>
                          <div className="flex items-center gap-2 mb-3">
                            <div className="flex-1 bg-gray-100 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${pip.progress}%`, background: '#dc2626' }}></div></div>
                            <span className="text-xs font-bold text-gray-700">{pip.progress}%</span>
                          </div>
                          <div className="text-xs text-gray-600 mb-2"><strong>Improvement Areas:</strong> {pip.improvementAreas}</div>
                          <button onClick={() => setCommentModal({ itemId: pip.id, itemType: 'pip' as any, itemTitle: pip.title, employeeId: pip.employeeId, employeeName: name })}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
                            style={{ background: BRAND + '15', color: BRAND }}>
                            <i className="ri-chat-3-line"></i> Add Comment
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {false && activeTab === 'review' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-800">Recommend for Review</h3>
                    <p className="text-xs text-gray-500 mt-0.5">Send review requests to employees for their work plans, KPIs, IPIs, or PIPs</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {deptStaff.map(s => {
                    const { name, initials } = getEmployeeDisplay(s);
                    return (
                      <div key={name} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ background: BRAND }}>
                            {initials}
                          </div>
                          <p className="font-semibold text-gray-800">{name}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {['Work Plan', 'KPIs', 'Quarterly Targets', 'IPIs', 'PIP'].map(item => (
                            <button key={item}
                              onClick={() => { setReviewModal({ employee: name, item, type: item }); setReviewNote(''); }}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap hover:bg-pink-50 transition-colors"
                              style={{ borderColor: BRAND, color: BRAND }}>
                              <i className="ri-feedback-line text-xs"></i>
                              Review {item}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {reviewToast && (
                  <div className="fixed top-20 right-6 z-[100] text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2" style={{ background: BRAND }}>
                    <i className="ri-checkbox-circle-line"></i><span className="text-sm font-medium">{reviewToast}</span>
                  </div>
                )}
              </div>
            )}

            {false && activeTab === 'staff' && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-800">Staff Performance Overview</h3>
                  <p className="text-xs text-gray-500">Click &quot;Review &amp; Comment&quot; to view and comment on each staff member&apos;s performance items</p>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  {deptStaff.map(s => {
                    const { name, initials } = getEmployeeDisplay(s);
                    const staffWP = workPlans.filter(w => {
                      const wpName = w.employee || w.employeeId || '';
                      return wpName === name || wpName === s;
                    });
                    const avgProgress = staffWP.length > 0 ? Math.round(staffWP.reduce((sum, w) => sum + w.progress, 0) / staffWP.length) : 0;
                    const employee = employees.find(e => (e.fullName || e.name) === name);
                    const staffId = employee?.employeeNumber || employee?.id || name;
                    
                    return (
                      <motion.div key={name} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ background: BRAND }}>
                            {initials}
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold text-gray-800">{name}</p>
                            <p className="text-xs text-gray-500">{staffWP.length} work plans &bull; {user?.dept || 'Department'}</p>
                          </div>
                          <div className="text-right mr-3">
                            <p className="text-2xl font-bold text-gray-800">{avgProgress}%</p>
                            <p className="text-xs text-gray-400">Avg Progress</p>
                          </div>
                          <button
                            onClick={() => setStaffReviewModal({ id: staffId, name: name, role: employee?.position || name, dept: user?.dept || 'Department' })}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                            style={{ background: BRAND }}>
                            <i className="ri-chat-3-line"></i> Review &amp; Comment
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-2">
                            <div className="h-2 rounded-full" style={{ width: `${avgProgress}%`, background: BRAND }}></div>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2 flex-wrap">
                          {staffWP.map(w => (
                            <span key={w.id} className={`text-xs px-2.5 py-1 rounded-full font-medium ${w.status === 'Completed' ? 'bg-green-100 text-green-700' : w.status === 'In Progress' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                              {w.objective.slice(0, 30)}...
                            </span>
                          ))}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {reviewModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-bold text-gray-800 mb-1">Recommend for Review</h3>
            <p className="text-sm text-gray-500 mb-4">
              Sending review request to <strong>{reviewModal.employee}</strong> for their <strong>{reviewModal.item}</strong>.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Review Notes *</label>
              <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} rows={3}
                placeholder="Specify what needs to be reviewed or updated..."
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReviewModal(null)}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
              <button onClick={() => {
                setReviewToast(`Review request sent to ${reviewModal.employee} for ${reviewModal.item}`);
                setTimeout(() => setReviewToast(''), 3500);
                setReviewModal(null);
                setReviewNote('');
              }} disabled={!reviewNote.trim()}
                className="flex-1 py-2.5 text-white rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                style={{ background: BRAND }}>
                Send Review Request
              </button>
            </div>
          </div>
        </div>
      )}

      {staffReviewModal && (
        <StaffReviewModal
          employee={staffReviewModal}
          onClose={() => setStaffReviewModal(null)}
        />
      )}

      {commentModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-bold text-gray-800 mb-1">Add Comment</h3>
            <p className="text-sm text-gray-500 mb-4">Your comment on <strong>{commentModal.itemTitle}</strong> will be visible to <strong>{commentModal.employeeName}</strong>.</p>
            <textarea value={commentText} onChange={e => setCommentText(e.target.value)} rows={4} maxLength={500}
              placeholder="Type your feedback or review note..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none resize-none" />
            <p className="text-xs text-gray-400 mt-1">{commentText.length}/500</p>
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setCommentModal(null); setCommentText(''); }}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
              <button onClick={handleSubmitComment} disabled={!commentText.trim()}
                className="flex-1 py-2.5 text-white rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                style={{ background: BRAND }}>Send Comment</button>
            </div>
          </div>
        </div>
      )}
    </HODLayout>
  );
}

