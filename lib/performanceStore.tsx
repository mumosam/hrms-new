'use client';
import { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export interface PerformanceComment {
  id: string;
  employeeId: string;
  itemType: 'workplan' | 'kpi' | 'ipi' | 'quarterly' | 'pip';
  itemId: string;
  itemTitle: string;
  commentBy: string;
  commentByRole: string;
  comment: string;
  createdAt: string;
  read: boolean;
}

export interface SharedDeptTarget {
  id: string;
  dept: string;
  title: string;
  description: string;
  quarter: string;
  expectedOutcomes: string;
  deadline: string;
  priority: 'High' | 'Medium' | 'Low';
  measurableObjectives: string;
  progress: number;
  status: 'Pending' | 'Ongoing' | 'Completed' | 'Delayed';
  createdAt: string;
}

export interface StoreEmployee {
  id: string;
  name: string;
  dept: string;
  role: string;
  employeeType: string;
  hod: string;
}

export interface StoreWorkPlan {
  id: string;
  employeeId: string;
  employee: string;
  department: string;
  role: string;
  employeeType: string;
  hod: string;
  objective: string;
  target: string;
  dueDate: string;
  linkedTarget?: string;
  status: string;
  progress: number;
}

export interface StoreKPI {
  id: string;
  employeeId: string;
  employee: string;
  department: string;
  role: string;
  employeeType: string;
  hod: string;
  kpiName: string;
  description: string;
  target: number;
  current: number;
  unit: string;
  period: string;
  status: string;
  progress: number;
}

export interface StoreQuarterlyTarget {
  id: string;
  employeeId: string;
  employee: string;
  department: string;
  role: string;
  employeeType: string;
  hod: string;
  quarter: string;
  title: string;
  description: string;
  target: string;
  unit?: string;
  dueDate: string;
  status: string;
  progress: number;
}

export interface StoreIPI {
  id: string;
  employeeId: string;
  employee: string;
  department: string;
  role: string;
  employeeType: string;
  hod: string;
  indicator: string;
  baseline: number;
  target: number;
  current: number;
  unit: string;
  workPlan?: { objective: string };
  progress: number;
}

export interface StorePIP {
  id: string;
  employeeId: string;
  employee: string;
  department: string;
  role: string;
  employeeType: string;
  hod: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  improvementAreas: string;
  status: string;
  progress: number;
}

export interface StoreAppraisal {
  id: string;
  employeeId: string;
  period: string;
  status: string;
  overallRating: number;
  selfAssessmentComments?: string;
  hodComments?: string;
  companyGoalRatings: { goalId: string; selfRating: number; hodRating?: number }[];
}

export interface StoreCompanyGoal {
  id: string;
  title: string;
}

interface PerformanceStore {
  comments: PerformanceComment[];
  deptTargets: SharedDeptTarget[];
  employees: StoreEmployee[];
  workPlans: StoreWorkPlan[];
  kpis: StoreKPI[];
  quarterlyTargets: StoreQuarterlyTarget[];
  ipis: StoreIPI[];
  pips: StorePIP[];
  appraisals: StoreAppraisal[];
  companyGoals: StoreCompanyGoal[];
  isLoading: boolean;
  addComment: (c: Omit<PerformanceComment, 'id' | 'createdAt' | 'read'>) => void;
  markRead: (commentId: string) => void;
  getCommentsFor: (employeeId: string, itemType?: string) => PerformanceComment[];
  addDeptTarget: (target: Omit<SharedDeptTarget, 'id' | 'createdAt'>) => void;
  getDeptTargets: (dept: string) => SharedDeptTarget[];
  updateDeptTarget: (id: string, updates: Partial<SharedDeptTarget>) => void;
  fetchDeptTargets: (dept: string) => Promise<void>;
  refreshDeptTargets: (dept: string) => Promise<void>;
  fetchEmployees: (dept?: string) => Promise<void>;
  fetchWorkPlans: (employeeId: string) => Promise<void>;
  fetchKPIs: (employeeId: string) => Promise<void>;
  fetchQuarterlyTargets: (employeeId: string) => Promise<void>;
  fetchIPIs: (employeeId: string) => Promise<void>;
  fetchPIPs: (employeeId: string) => Promise<void>;
  fetchAppraisals: (employeeId: string) => Promise<void>;
  fetchCompanyGoals: () => Promise<void>;
  fetchAllPerformanceData: (employeeId: string, dept?: string) => Promise<void>;
}

const PerformanceStoreContext = createContext<PerformanceStore | undefined>(undefined);

export function PerformanceStoreProvider({ children }: { children: ReactNode }) {
  const [comments, setComments] = useState<PerformanceComment[]>([]);
  const [deptTargets, setDeptTargets] = useState<SharedDeptTarget[]>([]);
  const [employees, setEmployees] = useState<StoreEmployee[]>([]);
  const [workPlans, setWorkPlans] = useState<StoreWorkPlan[]>([]);
  const [kpis, setKpis] = useState<StoreKPI[]>([]);
  const [quarterlyTargets, setQuarterlyTargets] = useState<StoreQuarterlyTarget[]>([]);
  const [ipis, setIpis] = useState<StoreIPI[]>([]);
  const [pips, setPips] = useState<StorePIP[]>([]);
  const [appraisals, setAppraisals] = useState<StoreAppraisal[]>([]);
  const [companyGoals, setCompanyGoals] = useState<StoreCompanyGoal[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 🔥 Fetch department targets from API
  const fetchDeptTargets = async (dept: string): Promise<void> => {
    if (!dept) return;
    try {
      const response = await fetch(`/api/performance/department-targets?dept=${encodeURIComponent(dept)}`);
      if (response.ok) {
        const data = await response.json();
        const mappedTargets: SharedDeptTarget[] = data.map((item: any) => ({
          id: item.id,
          dept: item.dept,
          title: item.title,
          description: item.description,
          quarter: item.quarter,
          expectedOutcomes: item.expectedOutcomes,
          deadline: item.deadline ? new Date(item.deadline).toISOString().split('T')[0] : '',
          priority: item.priority,
          measurableObjectives: item.measurableObjectives,
          progress: item.progress,
          status: item.status,
          createdAt: item.createdAt ? new Date(item.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        }));
        setDeptTargets(mappedTargets);
        console.log('📊 Fetched department targets:', mappedTargets.length);
      }
    } catch (error) {
      console.error('Error fetching department targets:', error);
    }
  };

  const refreshDeptTargets = fetchDeptTargets;

  // 🔥 Fetch employees from API
  const fetchEmployees = async (dept?: string): Promise<void> => {
    try {
      const url = dept ? `/api/employees?dept=${encodeURIComponent(dept)}` : '/api/employees';
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const mappedEmployees: StoreEmployee[] = data.map((emp: any) => ({
          id: emp.employeeNumber || emp.id,
          name: emp.fullName || emp.name,
          dept: emp.dept,
          role: emp.position || emp.role,
          employeeType: emp.employmentType || 'Employee',
          hod: emp.hod || emp.supervisorId || '',
        }));
        setEmployees(mappedEmployees);
        console.log('📊 Fetched employees:', mappedEmployees.length);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  // 🔥 Fetch work plans from API
  const fetchWorkPlans = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/workplans?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setWorkPlans(data);
        console.log('📊 Fetched work plans:', data.length);
      }
    } catch (error) {
      console.error('Error fetching work plans:', error);
    }
  };

  // 🔥 Fetch KPIs from API
  const fetchKPIs = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/kpis?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setKpis(data);
        console.log('📊 Fetched KPIs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching KPIs:', error);
    }
  };

  // 🔥 Fetch quarterly targets from API
  const fetchQuarterlyTargets = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/quarterly?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setQuarterlyTargets(data);
        console.log('📊 Fetched quarterly targets:', data.length);
      }
    } catch (error) {
      console.error('Error fetching quarterly targets:', error);
    }
  };

  // 🔥 Fetch IPIs from API
  const fetchIPIs = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/ipis?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setIpis(data);
        console.log('📊 Fetched IPIs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching IPIs:', error);
    }
  };

  // 🔥 Fetch PIPs from API
  const fetchPIPs = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/pips?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setPips(data);
        console.log('📊 Fetched PIPs:', data.length);
      }
    } catch (error) {
      console.error('Error fetching PIPs:', error);
    }
  };

  // 🔥 Fetch appraisals from API
  const fetchAppraisals = async (employeeId: string): Promise<void> => {
    if (!employeeId) return;
    try {
      const response = await fetch(`/api/performance/appraisals?employeeId=${encodeURIComponent(employeeId)}`);
      if (response.ok) {
        const data = await response.json();
        setAppraisals(data);
        console.log('📊 Fetched appraisals:', data.length);
      }
    } catch (error) {
      console.error('Error fetching appraisals:', error);
    }
  };

  // 🔥 Fetch company goals from API
  const fetchCompanyGoals = async (): Promise<void> => {
    try {
      const response = await fetch('/api/performance/company-goals');
      if (response.ok) {
        const data = await response.json();
        setCompanyGoals(data);
        console.log('📊 Fetched company goals:', data.length);
      }
    } catch (error) {
      console.error('Error fetching company goals:', error);
    }
  };

  // 🔥 Fetch all performance data for an employee
  const fetchAllPerformanceData = async (employeeId: string, dept?: string): Promise<void> => {
    if (!employeeId) return;
    setIsLoading(true);
    try {
      await Promise.all([
        fetchDeptTargets(dept || ''),
        fetchWorkPlans(employeeId),
        fetchKPIs(employeeId),
        fetchQuarterlyTargets(employeeId),
        fetchIPIs(employeeId),
        fetchPIPs(employeeId),
        fetchAppraisals(employeeId),
        fetchCompanyGoals(),
        fetchEmployees(dept),
      ]);
      console.log('✅ All performance data fetched successfully');
    } catch (error) {
      console.error('Error fetching all performance data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Comments functions
  const addComment = (c: Omit<PerformanceComment, 'id' | 'createdAt' | 'read'>) => {
    const newComment: PerformanceComment = {
      ...c,
      id: `PC${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      read: false,
    };
    setComments(prev => [newComment, ...prev]);
  };

  const markRead = (commentId: string) => {
    setComments(prev => prev.map(c => c.id === commentId ? { ...c, read: true } : c));
  };

  const getCommentsFor = (employeeId: string, itemType?: string) => {
    return comments.filter(c => c.employeeId === employeeId && (!itemType || c.itemType === itemType));
  };

  // 🔥 Add department target (with API save)
  const addDeptTarget = async (target: Omit<SharedDeptTarget, 'id' | 'createdAt'>): Promise<void> => {
    const newTarget: SharedDeptTarget = {
      ...target,
      id: `SDT-${target.dept}-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setDeptTargets(prev => [newTarget, ...prev]);
  };

  const getDeptTargets = (dept: string): SharedDeptTarget[] => {
    return deptTargets.filter(t => t.dept === dept);
  };

  const updateDeptTarget = (id: string, updates: Partial<SharedDeptTarget>) => {
    setDeptTargets(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };

  return (
    <PerformanceStoreContext.Provider
      value={{
        comments,
        deptTargets,
        employees,
        workPlans,
        kpis,
        quarterlyTargets,
        ipis,
        pips,
        appraisals,
        companyGoals,
        isLoading,
        addComment,
        markRead,
        getCommentsFor,
        addDeptTarget,
        getDeptTargets,
        updateDeptTarget,
        fetchDeptTargets,
        refreshDeptTargets,
        fetchEmployees,
        fetchWorkPlans,
        fetchKPIs,
        fetchQuarterlyTargets,
        fetchIPIs,
        fetchPIPs,
        fetchAppraisals,
        fetchCompanyGoals,
        fetchAllPerformanceData,
      }}
    >
      {children}
    </PerformanceStoreContext.Provider>
  );
}

export function usePerformanceStore() {
  const ctx = useContext(PerformanceStoreContext);
  if (!ctx) throw new Error('usePerformanceStore must be used within PerformanceStoreProvider');
  return ctx;
}