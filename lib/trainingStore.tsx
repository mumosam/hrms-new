'use client';
import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { TrainingRequest, RequestStatus } from '../app/hr/training/trainingModuleData';

// Extend the TrainingRequest type locally to include new fields
interface TrainingRequestExtended extends TrainingRequest {
  reviewComment?: string;
  reviewedBy?: string;
  reviewedOn?: string;
  hodNotified?: boolean;
  hodNotifiedOn?: string;
}

interface TrainingStoreContextType {
  trainingReqs: TrainingRequest[];
  updateTrainingReqs: (updater: (prev: TrainingRequest[]) => TrainingRequest[]) => void;
  isLoading: boolean;
  refreshTrainingReqs: (employeeId?: string) => Promise<void>;
  canActOnTraining: (user: any, training: TrainingRequest) => boolean;
  getTrainingWorkflowStatus: (status: RequestStatus) => string;
  getTrainingActors: (status: RequestStatus) => string[];
  addTrainingRequest: (request: TrainingRequest) => Promise<TrainingRequest>;
}

const TrainingStoreContext = createContext<TrainingStoreContextType | null>(null);

function mapDbToTrainingRequest(row: Record<string, unknown>): TrainingRequest {
  const fmt = (d: unknown) => {
    if (!d) return '';
    if (typeof d === 'string') return d.split('T')[0];
    return new Date(d as string).toISOString().split('T')[0];
  };
  return {
    id: row.id as string,
    employeeId: row.employeeId as string,
    employeeName: (row.employeeName as string) || ((row.employee as Record<string, unknown> | undefined)?.fullName as string) || (row.employeeId as string),
    dept: (row.dept as string) || ((row.employee as Record<string, unknown> | undefined)?.dept as string) || '',
    courseRequested: row.courseRequested as string,
    source: row.source as string | undefined,
    priority: row.priority as string | undefined,
    targetYear: row.targetYear as number | undefined,
    justification: row.justification as string,
    preferredStartDate: fmt(row.preferredStartDate),
    preferredEndDate: fmt(row.preferredEndDate),
    estimatedCost: Number(row.estimatedCost) || 0,
    dateSubmitted: fmt(row.dateSubmitted),
    status: row.status as RequestStatus,
    currentStage: row.currentStage as TrainingRequest['currentStage'],
    trainingProvider: row.trainingProvider as string | undefined,
    trainingMode: row.trainingMode as string | undefined,
    regNo: row.regNo as string | undefined,
    expectedOutcomes: row.expectedOutcomes as string | undefined,
    previousTraining: row.previousTraining as boolean | undefined,
    employeeEmail: row.employeeEmail as string | undefined,
    proformaInvoice: row.proformaInvoice as string | undefined,
    admissionLetter: row.admissionLetter as string | undefined,
    
    // ===== WORKFLOW FIELDS =====
    hrApprovedBy: row.hrApprovedBy as string | undefined,
    hrApprovedOn: row.hrApprovedOn ? fmt(row.hrApprovedOn) : undefined,
    hosApprovedBy: row.hosApprovedBy as string | undefined,
    hosApprovedOn: row.hosApprovedOn ? fmt(row.hosApprovedOn) : undefined,
    reviewComment: row.reviewComment as string | undefined,
    reviewedBy: row.reviewedBy as string | undefined,
    reviewedOn: row.reviewedOn ? fmt(row.reviewedOn) : undefined,
    hodNotified: row.hodNotified as boolean | undefined,
    hodNotifiedOn: row.hodNotifiedOn ? fmt(row.hodNotifiedOn) : undefined,
    ceoApprovedBy: row.ceoApprovedBy as string | undefined,
    financeApprovedBy: row.financeApprovedBy as string | undefined,
    financeApprovedOn: row.financeApprovedOn ? fmt(row.financeApprovedOn) : undefined,
    rejectReason: row.rejectReason as string | undefined,
    rejectedBy: row.rejectedBy as string | undefined,
    rejectedStage: row.rejectedStage as string | undefined,
    assignedProgramId: row.assignedProgramId as string | undefined,
  };
}

function mapTrainingRequestToDb(req: TrainingRequestExtended) {
  return {
    id: req.id,
    employeeId: req.employeeId,
    employeeEmail: req.employeeEmail || '',
    courseRequested: req.courseRequested,
    source: req.source || null,
    priority: req.priority || 'Medium',
    targetYear: req.targetYear || null,
    trainingProvider: req.trainingProvider || '',
    trainingMode: req.trainingMode || 'Physical',
    regNo: req.regNo || null,
    estimatedCost: req.estimatedCost,
    preferredStartDate: req.preferredStartDate,
    preferredEndDate: req.preferredEndDate,
    justification: req.justification,
    expectedOutcomes: req.expectedOutcomes || null,
    previousTraining: req.previousTraining || false,
    status: req.status,
    currentStage: req.currentStage,
    dateSubmitted: req.dateSubmitted,
    hrApprovedBy: req.hrApprovedBy || null,
    hrApprovedOn: req.hrApprovedOn || null,
    hosApprovedBy: req.hosApprovedBy || null,
    hosApprovedOn: req.hosApprovedOn || null,
    reviewComment: req.reviewComment || null,
    reviewedBy: req.reviewedBy || null,
    reviewedOn: req.reviewedOn || null,
    hodNotified: req.hodNotified || false,
    hodNotifiedOn: req.hodNotifiedOn || null,
    financeApprovedBy: req.financeApprovedBy || null,
    financeApprovedOn: req.financeApprovedOn || null,
    rejectReason: req.rejectReason || null,
    rejectedBy: req.rejectedBy || null,
    rejectedStage: req.rejectedStage || null,
    assignedProgramId: req.assignedProgramId || null,
  };
}

function getPersonalFetchScope(): { mine: boolean; employeeId?: string } {
  try {
    const stored = localStorage.getItem('auth_user');
    if (!stored) return { mine: false };
    const user = JSON.parse(stored);
    // 🔥 FIX: Include 'hod' role as well
    const personalRoles = ['employee', 'intern', 'hod'];
    if (personalRoles.includes(user.role)) {
      return { mine: true, employeeId: user.employeeId || user.id };
    }
    return { mine: false };
  } catch {
    return { mine: false };
  }
}

// Workflow helper functions with correct RequestStatus types
function canActOnTraining(user: any, training: TrainingRequest): boolean {
  if (!user || !training) return false;
  
  const userRole = user.role?.toLowerCase();
  const status = training.status;
  
  if (userRole === 'hr' && status === 'Submitted') {
    return true;
  }
  
  return false;
}

function getTrainingWorkflowStatus(status: RequestStatus): string {
  const workflow: Record<RequestStatus, string> = {
    'Submitted': 'HR Review',
    'HR Approved': 'Approved',
    'HR Review Requested': 'Applicant Review',
    'HOS Review Requested': 'HR Review',
    'HOS Approved': 'Approved',
    'Finance Approved': 'Approved',
    'Rejected': 'Rejected'
  };
  return workflow[status] || status;
}

function getTrainingActors(status: RequestStatus): string[] {
  const actors: Record<RequestStatus, string[]> = {
    'Submitted': ['HR'],
    'HR Approved': [],
    'HR Review Requested': [],
    'HOS Review Requested': ['HR'],
    'HOS Approved': [],
    'Finance Approved': [],
    'Rejected': []
  };
  return actors[status] || [];
}

export function TrainingStoreProvider({ children }: { children: ReactNode }) {
  const [trainingReqs, setTrainingReqs] = useState<TrainingRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pendingRequests, setPendingRequests] = useState<Set<string>>(new Set());

  const refreshTrainingReqs = async (employeeId?: string) => {
    try {
      setIsLoading(true);
      const scope = employeeId ? { mine: true, employeeId } : getPersonalFetchScope();
      
      // 🔥 FIX: Always fetch all requests for HOD to see department requests
      // But also fetch personal requests if employeeId is provided
      const url = employeeId 
        ? `/api/training/requests?employeeId=${encodeURIComponent(employeeId)}`
        : '/api/training/requests';
      
      console.log('📡 Fetching training requests from:', url);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch');
      const data = await response.json();
      console.log('📊 Fetched training requests:', data.length);
      setTrainingReqs(data.map((r: Record<string, unknown>) => mapDbToTrainingRequest(r)));
    } catch (error) {
      console.error('Error fetching training requests:', error);
      setTrainingReqs([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshTrainingReqs();
  }, []);

  // 🔥 FIXED: Add a training request with API call - prevents duplicate processing
  const addTrainingRequest = async (request: TrainingRequest): Promise<TrainingRequest> => {
    // 🔥 Check if this request is already being processed
    if (pendingRequests.has(request.id)) {
      console.log(`⚠️ Request ${request.id} is already being processed`);
      // Return the existing request from store if it exists
      const existing = trainingReqs.find(r => r.id === request.id);
      if (existing) {
        return existing;
      }
      throw new Error('Request is already being processed');
    }

    // 🔥 Check if the request already exists in the store
    const existingInStore = trainingReqs.find(r => r.id === request.id);
    if (existingInStore) {
      console.log(`⚠️ Request ${request.id} already exists in store`);
      return existingInStore;
    }

    // 🔥 Add to pending set
    pendingRequests.add(request.id);

    try {
      const dbRecord = mapTrainingRequestToDb(request as TrainingRequestExtended);
      
      const response = await fetch('/api/training/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-ID': request.id,
        },
        body: JSON.stringify(dbRecord),
      });

      if (response.status === 409) {
        const errorData = await response.json().catch(() => ({}));
        console.log('⚠️ Duplicate request detected by server:', errorData);
        
        // 🔥 Refresh to get the existing request
        await refreshTrainingReqs(request.employeeId);
        const found = trainingReqs.find(r => r.courseRequested === request.courseRequested && r.employeeId === request.employeeId);
        if (found) {
          return found;
        }
        throw new Error('You already have a pending request for this course.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ API Error:', errorData);
        throw new Error('Failed to save training request');
      }

      const saved = await response.json();
      const mapped = mapDbToTrainingRequest(saved);
      
      // 🔥 Update local state - only add if not already exists
      setTrainingReqs(prev => {
        if (prev.some(r => r.id === mapped.id)) {
          return prev;
        }
        return [mapped, ...prev];
      });

      return mapped;
    } finally {
      // 🔥 Remove from pending set after a delay
      setTimeout(() => {
        pendingRequests.delete(request.id);
      }, 2000);
    }
  };

  const updateTrainingReqs = (updater: (prev: TrainingRequest[]) => TrainingRequest[]) => {
    setTrainingReqs(prev => {
      const next = updater(prev);
      const changed = next.find(
        r =>
          !prev.some(
            p =>
              p.id === r.id &&
              p.status === r.status &&
              p.currentStage === r.currentStage
          )
      );
      const created = next.find(r => !prev.some(p => p.id === r.id));

      const record = created || changed;
      if (record) {
        const dbRecord = mapTrainingRequestToDb(record as TrainingRequestExtended);
        const isExisting = prev.some(p => p.id === record.id);
        const url = isExisting ? `/api/training/requests/${record.id}` : '/api/training/requests';
        const method = isExisting ? 'PUT' : 'POST';
        fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbRecord),
        })
          .then(res => (res.ok ? res.json() : null))
          .then(saved => {
            if (saved && created) {
              setTrainingReqs(current =>
                current.map(r => (r.id === record.id ? mapDbToTrainingRequest(saved) : r))
              );
            }
          })
          .catch(console.error);
      }
      return next;
    });
  };

  return (
    <TrainingStoreContext.Provider value={{ 
      trainingReqs, 
      updateTrainingReqs, 
      isLoading, 
      refreshTrainingReqs,
      canActOnTraining,
      getTrainingWorkflowStatus,
      getTrainingActors,
      addTrainingRequest,
    }}>
      {children}
    </TrainingStoreContext.Provider>
  );
}

export function useTrainingStore() {
  const ctx = useContext(TrainingStoreContext);
  if (!ctx) throw new Error('useTrainingStore must be used within TrainingStoreProvider');
  return ctx;
}
