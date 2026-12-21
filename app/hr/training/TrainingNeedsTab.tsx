'use client';
import { useState, useEffect } from 'react';
import { TrainingRequest, RequestStatus, ApprovalStage } from './trainingModuleData';
import { useTrainingStore } from '../../../lib/trainingStore';
import { formatDateOnly } from '../../../lib/dateOnly';
import { initialPrograms } from './trainingData';

const BRAND = '#B22698';

const STAGE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  HR: { label: 'Awaiting HR', color: '#d97706', bg: '#fef3c7', icon: 'ri-user-settings-line' },
  HOS: { label: 'Awaiting HOS', color: BRAND, bg: '#fce7f3', icon: 'ri-building-line' },
  Finance: { label: 'Awaiting Finance', color: '#065f46', bg: '#d1fae5', icon: 'ri-money-dollar-circle-line' },
  Complete: { label: 'Fully Approved', color: '#16a34a', bg: '#dcfce7', icon: 'ri-checkbox-circle-line' },
  ReviewRequested: { label: 'Review Requested', color: '#b45309', bg: '#fef3c7', icon: 'ri-edit-line' },
  Rejected: { label: 'Rejected', color: '#dc2626', bg: '#fee2e2', icon: 'ri-close-circle-line' },
  'HR Approved': { label: 'HR Approved', color: '#7c3aed', bg: '#ede9fe', icon: 'ri-check-double-line' },
  'HR Review Requested': { label: 'Review Requested', color: '#b45309', bg: '#fef3c7', icon: 'ri-edit-line' },
  'HOS Approved': { label: 'HOS Approved', color: '#059669', bg: '#d1fae5', icon: 'ri-check-double-line' },
  'Finance Approved': { label: 'Finance Approved', color: '#065f46', bg: '#d1fae5', icon: 'ri-check-double-line' },
};

const APPROVAL_STEPS = [
  { stage: 'HR' as ApprovalStage, label: 'HR Manager', icon: 'ri-user-settings-line', nextStage: 'Complete' as ApprovalStage, nextStatus: 'HR Approved' as RequestStatus },
];

// Helper to determine if a request is fully approved
const isFullyApproved = (req: TrainingRequest): boolean => {
  return req.currentStage === 'Complete' || req.status === 'HR Approved' || req.status === 'HOS Approved' || req.status === 'Finance Approved';
};

// Helper to get display status
const getDisplayStatus = (req: TrainingRequest): string => {
  if (req.currentStage === 'Rejected') return 'Rejected';
  if (req.currentStage === 'ReviewRequested' || req.status === 'HR Review Requested') return 'Review Requested';
  if (isFullyApproved(req)) return 'Approved';
  return STAGE_CONFIG[req.currentStage]?.label || req.currentStage;
};

export default function TrainingNeedsTab() {
  const { trainingReqs, updateTrainingReqs, refreshTrainingReqs } = useTrainingStore();
  const [requests, setRequests] = useState<TrainingRequest[]>([]);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [reviewModal, setReviewModal] = useState<TrainingRequest | null>(null);
  const [assignModal, setAssignModal] = useState<TrainingRequest | null>(null);
  const [reviewReason, setReviewReason] = useState('');
  const [selectedProgram, setSelectedProgram] = useState('');
  const [toast, setToast] = useState('');
  const [viewFilter, setViewFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const today = new Date().toISOString().split('T')[0];

  // Sync with training store
  useEffect(() => {
    setRequests(trainingReqs);
  }, [trainingReqs]);

  // Refresh on mount
  useEffect(() => {
    refreshTrainingReqs();
  }, []);

  // Filter requests
  const filtered = requests.filter(r => {
    const ms = stageFilter === 'all' || r.currentStage === stageFilter;
    const mq = !search || r.employeeName.toLowerCase().includes(search.toLowerCase()) ||
      r.courseRequested.toLowerCase().includes(search.toLowerCase()) ||
      r.dept.toLowerCase().includes(search.toLowerCase());
    
    // View filter
    let vf = true;
    if (viewFilter === 'pending') {
      vf = r.currentStage === 'HR' && r.status === 'Submitted';
    } else if (viewFilter === 'approved') {
      vf = isFullyApproved(r);
    } else if (viewFilter === 'rejected') {
      vf = r.currentStage === 'Rejected';
    }
    
    return ms && mq && vf;
  });

  // HR portal: show all requests with proper categorization
  const pendingRequests = filtered.filter(r => 
    r.currentStage === 'HR' && r.status === 'Submitted'
  );
  const approvedRequests = filtered.filter(r => isFullyApproved(r));
  const rejectedRequests = filtered.filter(r => r.currentStage === 'Rejected');

  const handleApprove = (req: TrainingRequest) => {
    if (req.currentStage !== 'HR') {
      showToast(`This request is at "${STAGE_CONFIG[req.currentStage]?.label || req.currentStage}" stage. HR can only approve "Awaiting HR" requests.`);
      return;
    }
    setAssignModal(req);
    setSelectedProgram('');
  };

  const handleReviewAttempt = (req: TrainingRequest) => {
    if (req.currentStage !== 'HR') {
      showToast(`Cannot reject: request is already at "${STAGE_CONFIG[req.currentStage]?.label || req.currentStage}" stage.`);
      return;
    }
    setReviewModal(req);
    setReviewReason('');
  };

  const advanceStage = (req: TrainingRequest, programId?: string) => {
    const step = APPROVAL_STEPS.find(s => s.stage === req.currentStage);
    if (!step) return;

    const approvalFields: Partial<TrainingRequest> = {};
    if (req.currentStage === 'HR') {
      approvalFields.hrApprovedBy = 'HR Manager';
      approvalFields.hrApprovedOn = today;
    } else if (req.currentStage === 'HOS') {
      approvalFields.hosApprovedBy = 'Head of Secretariat';
      approvalFields.hosApprovedOn = today;
    }

    const updater = (prev: TrainingRequest[]) => prev.map(r => r.id === req.id ? {
      ...r,
      ...approvalFields,
      status: step.nextStatus,
      currentStage: step.nextStage,
      assignedProgramId: programId || r.assignedProgramId,
    } : r);
    
    updateTrainingReqs(updater);
    setRequests(prev => prev.map(r => r.id === req.id ? {
      ...r,
      ...approvalFields,
      status: step.nextStatus,
      currentStage: step.nextStage,
      assignedProgramId: programId || r.assignedProgramId,
    } : r));

    const stageLabel = STAGE_CONFIG[step.nextStage]?.label || step.nextStage;
    showToast(step.nextStage === 'Complete' ? 'Training request approved by HR.' : `✅ Approved by ${step.label}. Now forwarded to ${stageLabel}.`);
    setAssignModal(null);
  };

  const confirmReviewRequest = () => {
    if (!reviewModal || !reviewReason.trim()) return;
    const reviewUpdater = (prev: TrainingRequest[]) => prev.map(r => r.id === reviewModal.id ? {
      ...r,
      status: 'HR Review Requested' as RequestStatus,
      currentStage: 'ReviewRequested' as ApprovalStage,
      reviewComment: reviewReason.trim(),
      reviewedBy: 'HR',
      reviewedOn: today,
    } : r);
    updateTrainingReqs(reviewUpdater);
    setRequests(prev => prev.map(r => r.id === reviewModal.id ? { ...r, status: 'HR Review Requested', currentStage: 'ReviewRequested', reviewComment: reviewReason.trim(), reviewedBy: 'HR', reviewedOn: today } : r));
    showToast('Review requested. The applicant was notified.');
    setReviewModal(null);
    setReviewReason('');
  };

  const stageCounts = APPROVAL_STEPS.reduce((acc, s) => {
    acc[s.stage] = requests.filter(r => r.currentStage === s.stage && r.status === 'Submitted').length;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      {/* Workflow Status */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-3">HR Decision</p>
        <div className="flex items-center gap-2 flex-wrap">
          {APPROVAL_STEPS.map((step, idx) => {
            const cfg = STAGE_CONFIG[step.stage];
            const count = stageCounts[step.stage] || 0;
            return (
              <div key={step.stage} className="flex items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border" style={{ borderColor: cfg.color + '40', background: cfg.bg }}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ background: cfg.color }}>
                    {idx + 1}
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: cfg.color }}>{step.label}</p>
                    {count > 0 && <p className="text-xs" style={{ color: cfg.color }}>{count} pending</p>}
                  </div>
                </div>
                {idx < APPROVAL_STEPS.length - 1 && (
                  <i className="ri-arrow-right-line text-gray-300"></i>
                )}
              </div>
            );
          })}
          <i className="ri-arrow-right-line text-gray-300"></i>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-green-200 bg-green-50">
            <i className="ri-checkbox-circle-line text-green-600"></i>
            <p className="text-xs font-semibold text-green-700">Fully Approved</p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewFilter('all')}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: '#f3f4f6' }}>
            <i className="ri-file-list-3-line text-lg text-gray-600"></i>
          </div>
          <p className="text-2xl font-bold text-gray-800">{requests.length}</p>
          <p className="text-sm text-gray-500 mt-0.5">Total Requests</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewFilter('pending')}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: '#fef3c7' }}>
            <i className="ri-time-line text-lg text-amber-600"></i>
          </div>
          <p className="text-2xl font-bold text-gray-800">{pendingRequests.length}</p>
          <p className="text-sm text-gray-500 mt-0.5">Pending</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewFilter('approved')}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: '#dcfce7' }}>
            <i className="ri-checkbox-circle-line text-lg text-green-600"></i>
          </div>
          <p className="text-2xl font-bold text-gray-800">{approvedRequests.length}</p>
          <p className="text-sm text-gray-500 mt-0.5">Approved</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewFilter('rejected')}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background: '#fee2e2' }}>
            <i className="ri-close-circle-line text-lg text-red-600"></i>
          </div>
          <p className="text-2xl font-bold text-gray-800">{rejectedRequests.length}</p>
          <p className="text-sm text-gray-500 mt-0.5">Rejected</p>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-semibold text-gray-800">
              Training Requests 
              <span className="ml-2 text-sm font-normal text-gray-400">
                {viewFilter === 'all' ? '(All)' : 
                 viewFilter === 'pending' ? '(Pending)' : 
                 viewFilter === 'approved' ? '(Approved)' : '(Rejected)'}
              </span>
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {filtered.length} request(s) found
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search requests..."
                className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-1.5 text-sm w-48 outline-none" />
              <div className="w-4 h-4 flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2">
                <i className="ri-search-line text-gray-400 text-sm"></i>
              </div>
            </div>
            <div className="relative">
              <select value={stageFilter} onChange={e => setStageFilter(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm outline-none cursor-pointer pr-8 bg-white appearance-none">
                <option value="all">All Stages</option>
                <option value="HR">Awaiting HR</option>
                <option value="Complete">Fully Approved</option>
                <option value="ReviewRequested">Review Requested</option>
                <option value="Rejected">Rejected</option>
              </select>
              <div className="w-4 h-4 flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                <i className="ri-arrow-down-s-line text-gray-400 text-sm"></i>
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                {['Employee', 'Course Requested', 'Justification', 'Cost', 'Submitted', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-500 px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const cfg = STAGE_CONFIG[r.currentStage] || STAGE_CONFIG['HR'];
                const displayStatus = getDisplayStatus(r);
                const isPending = r.currentStage === 'HR' && r.status === 'Submitted';
                const isApproved = isFullyApproved(r);
                const isRejected = r.currentStage === 'Rejected';
                
                return (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-800">{r.employeeName}</p>
                      <p className="text-xs text-gray-400">{r.dept}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 max-w-[180px]">
                      <p className="truncate font-medium">{r.courseRequested}</p>
                      <p className="text-xs text-gray-400">{formatDateOnly(r.preferredStartDate)} → {formatDateOnly(r.preferredEndDate)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-[200px]">
                      <p className="line-clamp-2">{r.justification}</p>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-gray-800">KES {r.estimatedCost.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.dateSubmitted}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                        style={{ color: cfg.color, background: cfg.bg }}>
                        <i className={cfg.icon}></i>
                        {displayStatus}
                      </span>
                      {r.rejectReason && (
                        <p className="text-xs text-red-500 mt-1 max-w-[150px] truncate">{r.rejectReason}</p>
                      )}
                      {isApproved && r.assignedProgramId && (
                        <p className="text-xs text-green-500 mt-1">Program: {r.assignedProgramId}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {isPending && r.currentStage === 'HR' && (
                          <>
                            <button onClick={() => handleApprove(r)}
                              className="text-xs px-3 py-1.5 rounded-lg cursor-pointer font-semibold text-white whitespace-nowrap hover:opacity-80"
                              style={{ background: '#16a34a' }}>
                              Approve
                            </button>
                            <button onClick={() => handleReviewAttempt(r)}
                              className="text-xs px-3 py-1.5 rounded-lg cursor-pointer font-semibold text-white whitespace-nowrap hover:opacity-80 bg-amber-600">
                              Request Review
                            </button>
                          </>
                        )}
                        {r.currentStage === 'ReviewRequested' && <span className="text-xs font-semibold text-amber-700 px-2">Review requested</span>}
                        {isApproved && (
                          <span className="text-xs text-green-600 font-semibold px-2">
                            <i className="ri-check-double-line mr-1"></i>Approved
                          </span>
                        )}
                        {isRejected && (
                          <span className="text-xs text-red-600 font-semibold px-2">
                            <i className="ri-close-line mr-1"></i>Rejected
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-gray-400 text-sm">
                    <div className="w-10 h-10 flex items-center justify-center mx-auto mb-2">
                      <i className="ri-inbox-line text-3xl text-gray-300"></i>
                    </div>
                    No requests found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review request modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-amber-50">
              <h2 className="font-bold text-gray-800 text-lg">Request Review</h2>
              <button onClick={() => setReviewModal(null)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <i className="ri-close-line text-gray-600 text-xl"></i>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm font-semibold text-gray-800">{reviewModal.courseRequested}</p>
                <p className="text-xs text-gray-500 mt-1">{reviewModal.employeeName} · {reviewModal.dept}</p>
                <p className="text-xs text-gray-500 mt-1">The applicant will receive this note and can update their request.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Review note <span className="text-red-500">*</span></label>
                <textarea value={reviewReason} onChange={e => setReviewReason(e.target.value)}
                  rows={3} maxLength={500} placeholder="Explain what the applicant should review..."
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-amber-400 resize-none" />
                <p className="text-xs text-gray-400 mt-1">{reviewReason.length}/500 characters</p>
              </div>
              <div className="flex gap-3">
                <button onClick={confirmReviewRequest} disabled={!reviewReason.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-semibold cursor-pointer hover:bg-amber-700 disabled:opacity-50">
                  Send Review Request
                </button>
                <button onClick={() => setReviewModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold cursor-pointer hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign/Approve Modal */}
      {assignModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between" style={{ background: BRAND }}>
              <h2 className="font-bold text-white text-lg">HR Approval — Step 1 of 2</h2>
              <button onClick={() => setAssignModal(null)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <i className="ri-close-line text-white text-xl"></i>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm font-semibold text-gray-800">{assignModal.courseRequested}</p>
                <p className="text-xs text-gray-500 mt-1">{assignModal.employeeName} · {assignModal.dept}</p>
                <p className="text-xs text-gray-400 mt-1">KES {assignModal.estimatedCost.toLocaleString()}</p>
              </div>
              <div className="rounded-xl p-3" style={{ background: '#fce7f3' }}>
                <p className="text-xs font-semibold mb-2" style={{ color: BRAND }}>After HR approval, request moves to:</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium" style={{ color: BRAND }}>HOS</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assign to Program (optional)</label>
                <div className="relative">
                  <select value={selectedProgram} onChange={e => setSelectedProgram(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none pr-8 appearance-none bg-white cursor-pointer">
                    <option value="">— Approve without assigning —</option>
                    {initialPrograms.filter(p => p.status !== 'Completed').map(p => (
                      <option key={p.id} value={p.id}>{p.title} ({p.start})</option>
                    ))}
                  </select>
                  <div className="w-4 h-4 flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <i className="ri-arrow-down-s-line text-gray-400 text-sm"></i>
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => advanceStage(assignModal, selectedProgram || undefined)}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold cursor-pointer hover:opacity-90"
                  style={{ background: BRAND }}>
                  Approve Training Request
                </button>
                <button onClick={() => setAssignModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold cursor-pointer hover:bg-gray-50">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
