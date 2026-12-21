"use client";

import { useState, useEffect, useRef } from 'react';
import HOSLayout from '../../../components/HOSLayout';
import { useAuth } from '../../../lib/authContext';
import { useTrainingStore } from '../../../lib/trainingStore';
import { formatDateOnly } from '../../../lib/dateOnly';
import { initialPrograms, TrainingProgram } from '../../hr/training/trainingData';
import { trainingEvaluations, TrainingEvaluation, TrainingRequest, RequestStatus, ApprovalStage } from '../../hr/training/trainingModuleData';
import ProgramViewModal from '../../../components/ProgramViewModal';
import { BookOpen, GraduationCap, Award, Search, Plus, Calendar, Clock, Users, FileText, CheckCircle, AlertCircle, Eye, ThumbsUp, RefreshCw } from 'lucide-react';

// Placeholder modals
function ProgramDetailModalPlaceholder({ program, onClose }: { program: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold">{program?.title}</h2>
        </div>
        <div className="p-6">
          <p className="text-gray-600">{program?.description || 'Program details'}</p>
        </div>
        <div className="p-6 border-t border-gray-100">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg">Close</button>
        </div>
      </div>
    </div>
  );
}

function ReactionSurveyModalPlaceholder({ program, employeeName, onClose, onSubmit }: { program: any; employeeName: string; onClose: () => void; onSubmit: (data: any) => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const handleSubmit = () => {
    onSubmit({
      programId: program?.id,
      programTitle: program?.title,
      overallRating: rating || 3,
      overallComment: comment || 'No additional comments.',
      date: new Date().toISOString().split('T')[0],
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold">Rate Training</h2>
          <p className="text-gray-500">{program?.title}</p>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Overall Rating</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(n => (
                <button key={n} onClick={() => setRating(n)} className={`w-10 h-10 rounded-lg border ${rating === n ? 'bg-purple-600 text-white border-purple-600' : 'border-gray-200'}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Comments</label>
            <textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} className="w-full border rounded-lg p-2" />
          </div>
        </div>
        <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg">Cancel</button>
          <button onClick={handleSubmit} className="px-4 py-2 bg-purple-600 text-white rounded-lg">Submit</button>
        </div>
      </div>
    </div>
  );
}

function LearningDetailModalPlaceholder({ evaluation, onClose }: { evaluation: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold">Learning Details</h2>
        </div>
        <div className="p-6">
          <p className="text-gray-600">Learning evaluation details</p>
        </div>
        <div className="p-6 border-t border-gray-100">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-lg">Close</button>
        </div>
      </div>
    </div>
  );
}

export default function HOSTrainingPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { trainingReqs, updateTrainingReqs, refreshTrainingReqs, isLoading: storeLoading } = useTrainingStore();
  
  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showReactionModal, setShowReactionModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState<any>(null);
  const [selectedCompleted, setSelectedCompleted] = useState<any>(null);
  const [selectedReviewRequest, setSelectedReviewRequest] = useState<TrainingRequest | null>(null);
  const [showCertificateUpload, setShowCertificateUpload] = useState(false);
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hosRequests, setHosRequests] = useState<TrainingRequest[]>([]);
  const [isLoadingHos, setIsLoadingHos] = useState(true);

  const [localEvals] = useState<TrainingEvaluation[]>(trainingEvaluations);

  const [trainingForm, setTrainingForm] = useState({
    courseName: '',
    provider: '',
    mode: '',
    regNumber: '',
    cost: '',
    startDate: '',
    endDate: '',
    justification: '',
    expectedOutcomes: '',
    previousTraining: false,
    proformaInvoice: null as File | null,
    admissionLetter: null as File | null,
    email: '',
  });

  // Toast state
  const [toast, setToast] = useState('');
  const setShowToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // 🔥 Fetch HOS requests by name directly from the API
  const fetchHOSRequests = async () => {
    if (!user?.name) return;
    
    try {
      setIsLoadingHos(true);
      const encodedName = encodeURIComponent(user.name);
      const response = await fetch(`/api/training/requests?employeeName=${encodedName}`);
      if (response.ok) {
        const data = await response.json();
        console.log('📊 Fetched HOS requests by name:', data.length);
        // Map to TrainingRequest format
        const mapped = data.map((r: any) => ({
          id: r.id,
          employeeId: r.employeeId,
          employeeName: r.employeeName || user.name,
          dept: r.dept,
          courseRequested: r.courseRequested,
          justification: r.justification,
          trainingProvider: r.trainingProvider,
          trainingMode: r.trainingMode,
          regNo: r.regNo,
          estimatedCost: r.estimatedCost,
          preferredStartDate: r.preferredStartDate,
          preferredEndDate: r.preferredEndDate,
          expectedOutcomes: r.expectedOutcomes,
          previousTraining: r.previousTraining,
          dateSubmitted: r.dateSubmitted,
          status: r.status,
          currentStage: r.currentStage,
        }));
        setHosRequests(mapped);
        return mapped;
      }
    } catch (error) {
      console.error('Error fetching HOS requests:', error);
    } finally {
      setIsLoadingHos(false);
    }
    return [];
  };

  // 🔥 Fetch training requests on mount
  useEffect(() => {
    if (user) {
      Promise.all([
        refreshTrainingReqs(),
        fetchHOSRequests()
      ]).finally(() => {
        // Done loading
      });
    }
  }, [user]);

  // Now we can do conditional returns after ALL hooks are called
  if (authLoading || storeLoading || isLoadingHos) {
    return (
      <HOSLayout title="Training & Development">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            <p className="text-gray-400 text-sm mt-2">Loading...</p>
          </div>
        </div>
      </HOSLayout>
    );
  }

  if (!user) {
    return (
      <HOSLayout title="Training & Development">
        <div className="flex justify-center items-center h-64">
          <p className="text-gray-400">Please login to view this page</p>
        </div>
      </HOSLayout>
    );
  }

  console.log('🔍 HOS Name:', user.name);
  console.log('🔍 Hos requests from API:', hosRequests.length);
  console.log('🔍 Store requests:', trainingReqs.length);

  // 🔥 Use the name-fetched requests for "My Requests"
  const myRequests = hosRequests.filter((r: TrainingRequest) => {
    if (!r) return false;
    const reqName = (r.employeeName || '').toLowerCase();
    const userName = (user.name || '').toLowerCase();
    
    // Check if the request's employee name matches the HOS name
    if (reqName === userName || reqName.includes(userName) || userName.includes(reqName)) {
      return true;
    }
    // Check if the request ID starts with REQ-HOS-
    if (r.id && r.id.toLowerCase().startsWith('req-hos-')) {
      return true;
    }
    return false;
  });

  console.log('🔍 Final myRequests count:', myRequests.length);

  // Get ALL requests forwarded to HOS (including approved ones) - for Review tab
  const hosReviewRequests = (trainingReqs || []).filter(
    (r: TrainingRequest) => r.status === 'HR Approved' || r.status === 'HOS Approved' || r.status === 'HOS Review Requested'
  );

  const pendingRequestsCount = myRequests.filter((r: TrainingRequest) => r.status === 'Submitted').length;
  const pendingReviewCount = 0;
  const approvedCount = hosReviewRequests.filter((r: TrainingRequest) => ['HR Approved', 'HOS Approved'].includes(r.status)).length;

  // Build completed programs from evaluations
  const hosEmployeeIdForEval = user?.employeeId || user?.id || 'hos-001';
  const hosCompleted = localEvals
    .filter((e: any) => e.employeeId === hosEmployeeIdForEval || e.employeeName === user?.name)
    .map((e: any) => ({
      id: e.id,
      userId: user?.id,
      programTitle: e.programTitle || 'Training Program',
      completedDate: e.completedDate || e.evalDate,
      score: e.l2PostScore || 85,
      remarks: e.l2Status === 'Pass' ? 'Demonstrated competency in all assessed areas' : 'Needs additional support',
    }))
    .sort((a: any, b: any) => new Date(b.completedDate).getTime() - new Date(a.completedDate).getTime());

  const filteredPrograms = initialPrograms.filter((p: any) =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.provider.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle HOS Approval
  const handleHOSApprove = (req: TrainingRequest) => {
    const updater = (prev: TrainingRequest[]): TrainingRequest[] => prev.map(r => 
      r.id === req.id ? {
        ...r,
        status: 'HOS Approved' as RequestStatus,
        currentStage: 'Complete' as ApprovalStage,
        hosApprovedBy: user?.name,
        hosApprovedOn: new Date().toISOString().split('T')[0],
        reviewComment: undefined,
        reviewedBy: undefined,
        reviewedOn: undefined,
      } : r
    );
    if (updateTrainingReqs) {
      updateTrainingReqs(updater);
      setShowToast('✅ Training request approved. The applicant has been notified.');
    }
  };

  // Handle HOS Review Request
  const handleHOSReview = (req: TrainingRequest) => {
    setSelectedReviewRequest(req);
    setReviewComment('');
    setShowReviewModal(true);
  };

  // Submit HOS Review
  const submitHOSReview = () => {
    if (!selectedReviewRequest) return;
    
    if (!reviewComment.trim()) {
      alert('Please provide review comments');
      return;
    }

    const updater = (prev: TrainingRequest[]): TrainingRequest[] => {
      return prev.map(r => {
        if (r.id === selectedReviewRequest.id) {
          return {
            ...r,
            status: 'HOS Review Requested' as RequestStatus,
            currentStage: 'HR' as ApprovalStage,
            reviewComment: reviewComment,
            reviewedBy: user?.name,
            reviewedOn: new Date().toISOString().split('T')[0],
          };
        }
        return r;
      });
    };
    
    if (updateTrainingReqs) {
      updateTrainingReqs(updater);
      setShowReviewModal(false);
      setSelectedReviewRequest(null);
      setReviewComment('');
      setShowToast('🔄 Review requested. Employee has been notified to resubmit with changes.');
    }
  };

  const validateTrainingForm = () => {
    const errors: string[] = [];
    if (!trainingForm.courseName.trim()) errors.push('Course Name is required');
    if (!trainingForm.provider.trim()) errors.push('Training Provider is required');
    if (!trainingForm.mode) errors.push('Training Mode is required');
    if (!trainingForm.regNumber.trim()) errors.push('Registration Number is required');
    if (trainingForm.regNumber.trim() && (!/[a-zA-Z]/.test(trainingForm.regNumber) || !/[0-9]/.test(trainingForm.regNumber))) errors.push('Registration Number must contain both letters and numbers');
    if (!trainingForm.email.trim() || !/^\S+@\S+\.\S+$/.test(trainingForm.email)) errors.push('A valid email address is required for updates');
    if (!trainingForm.cost.trim()) errors.push('Estimated Cost is required');
    if (!trainingForm.startDate) errors.push('Start Date is required');
    else if (trainingForm.startDate < new Date().toISOString().split('T')[0]) errors.push('Start Date cannot be in the past');
    if (!trainingForm.endDate) errors.push('End Date is required');
    else if (trainingForm.endDate <= trainingForm.startDate) {
      errors.push('End Date must be after Start Date');
    }
    if (!trainingForm.justification.trim()) errors.push('Justification is required');
    if (!trainingForm.expectedOutcomes.trim()) errors.push('Expected Outcomes are required');
    if (!trainingForm.proformaInvoice) errors.push('Proforma Invoice is required');
    if (!trainingForm.admissionLetter) errors.push('Admission Letter is required');
    setFormErrors(errors);
    return errors.length === 0;
  };

  const handleRequestSubmit = async () => {
    if (!validateTrainingForm()) return;
    
    setIsSubmitting(true);

    const userName = user?.name || 'HOS User';
    const userDept = user?.dept || 'Executive';
    const userId = user?.id || '';
    const employeeId = user?.employeeId || '';

    const finalEmployeeId = employeeId || userId;

    console.log('🔍 Submitting with employeeId:', finalEmployeeId);
    console.log('🔍 User name:', userName);

    const newReq = {
      id: `REQ-HOS-${Date.now()}`,
      employeeId: finalEmployeeId,
      employeeName: userName,
      dept: userDept,
      courseRequested: trainingForm.courseName,
      justification: trainingForm.justification,
      trainingProvider: trainingForm.provider,
      trainingMode: trainingForm.mode,
      regNo: trainingForm.regNumber,
      estimatedCost: parseFloat(trainingForm.cost) || 0,
      preferredStartDate: trainingForm.startDate,
      preferredEndDate: trainingForm.endDate,
      expectedOutcomes: trainingForm.expectedOutcomes,
      previousTraining: trainingForm.previousTraining,
      dateSubmitted: new Date().toISOString().split('T')[0],
      status: 'Submitted',
      currentStage: 'HR',
      employeeEmail: trainingForm.email,
      proformaInvoice: trainingForm.proformaInvoice?.name || null,
      admissionLetter: trainingForm.admissionLetter?.name || null,
    };

    console.log('📝 New HOS training request:', newReq);

    try {
      const response = await fetch('/api/training/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newReq),
      });

      if (response.status === 409) {
        const errorData = await response.json().catch(() => ({}));
        console.log('⚠️ Duplicate request detected:', errorData);
        setShowToast('You already have a pending request for this course.');
        setIsSubmitting(false);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ API Error:', errorData);
        setShowToast('Error submitting training request. Please try again.');
        setIsSubmitting(false);
        return;
      }

      const savedRequest = await response.json();
      console.log('✅ Training request saved:', savedRequest);

      // 🔥 Refresh HOS requests by name
      await fetchHOSRequests();

      setTrainingForm({
        courseName: '',
        provider: '',
        mode: '',
        regNumber: '',
        cost: '',
        startDate: '',
        endDate: '',
        justification: '',
        expectedOutcomes: '',
        previousTraining: false,
        proformaInvoice: null,
        admissionLetter: null,
        email: '',
      });
      setFormErrors([]);
      setShowRequestModal(false);
      setShowToast('✅ Training request submitted successfully!');
      
    } catch (error) {
      console.error('❌ Error submitting training request:', error);
      setShowToast('Error submitting training request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReactionSubmit = () => {
    setShowReactionModal(false);
    setSelectedCompleted(null);
  };

  const handleCertificateUpload = () => {
    setShowCertificateUpload(false);
    setCertificateFile(null);
    setSelectedCompleted(null);
  };

  return (
    <HOSLayout title="Training & Development">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium">
          {toast}
        </div>
      )}

      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Training & Development</h1>
            <p className="text-gray-500 mt-1">Manage your professional growth</p>
          </div>
          <button
            onClick={() => setShowRequestModal(true)}
            className="mt-4 md:mt-0 flex items-center gap-2 bg-[#b22698] text-white px-4 py-2 rounded-lg hover:bg-[#9a1f84] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Request Training
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#b22698]/10 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-[#b22698]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Available Programs</p>
                <p className="text-xl font-bold text-gray-900">{initialPrograms.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">My Enrolled</p>
                <p className="text-xl font-bold text-gray-900">
                  {initialPrograms.filter((p: any) => p.enrolledStaff?.some((s: any) => s.staffId === user?.employeeId)).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <Award className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-xl font-bold text-gray-900">{hosCompleted.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-50 rounded-lg flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Requests</p>
                <p className="text-xl font-bold text-gray-900">{pendingRequestsCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('review')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center">
                <Eye className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Pending Review</p>
                <p className="text-xl font-bold text-purple-600">{pendingReviewCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setActiveTab('review')}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Approved</p>
                <p className="text-xl font-bold text-green-600">{approvedCount}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-6">
          <div className="flex border-b border-gray-100">
            {[
              { id: 'overview', label: 'Overview', icon: BookOpen },
              { id: 'review', label: 'Review Requests', icon: Eye, badge: pendingReviewCount + approvedCount },
              { id: 'completed', label: 'Completed Programs', icon: Award },
              { id: 'requests', label: 'My Requests', icon: FileText },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-[#b22698] text-[#b22698]'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="ml-1 px-2 py-0.5 text-xs bg-[#b22698] text-white rounded-full">
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Available Training Programs</h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search programs..."
                      className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPrograms.map((program: any) => (
                    <div
                      key={program.id}
                      onClick={() => setSelectedProgram(program)}
                      className="bg-gray-50 rounded-lg p-4 cursor-pointer hover:bg-gray-100 transition-colors border border-gray-100"
                    >
                      <h4 className="font-semibold text-gray-900">{program.title}</h4>
                      <p className="text-sm text-gray-500 mt-1">{program.provider}</p>
                      <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {program.duration}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {program.enrolled}/{program.capacity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Review Requests Tab */}
            {activeTab === 'review' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Training Requests</h3>
                  <div className="flex gap-2">
                    <span className="text-sm text-gray-500">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs">Pending: {pendingReviewCount}</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs ml-2">Approved: {approvedCount}</span>
                    </span>
                  </div>
                </div>

                {hosReviewRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                    <p>No training requests from HR</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {hosReviewRequests.map((req: TrainingRequest) => {
                      const isPending = false;
                      const isApproved = req.status === 'HR Approved' || req.status === 'HOS Approved';
                      const isReviewed = req.status === 'HOS Review Requested';
                      
                      let statusBadge;
                      let statusColor;
                      let statusBg;
                      
                      if (isApproved) {
                        statusBadge = req.status === 'HR Approved' ? 'Approved by HR ✓' : 'Approved ✓';
                        statusColor = 'text-green-700';
                        statusBg = 'bg-green-100';
                      } else if (isReviewed) {
                        statusBadge = 'Review Requested';
                        statusColor = 'text-yellow-700';
                        statusBg = 'bg-yellow-100';
                      } else {
                        statusBadge = 'Pending Review';
                        statusColor = 'text-blue-700';
                        statusBg = 'bg-blue-100';
                      }

                      return (
                        <div key={req.id} className={`bg-gray-50 rounded-lg p-4 border ${
                          isApproved ? 'border-green-300 bg-green-50' :
                          isReviewed ? 'border-yellow-300 bg-yellow-50' :
                          'border-gray-100'
                        }`}>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-semibold text-gray-900">{req.courseRequested}</h4>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusBg} ${statusColor}`}>
                                  {statusBadge}
                                </span>
                              </div>
                              <p className="text-sm text-gray-500">{req.employeeName} • {req.dept} • {req.trainingProvider || 'N/A'}</p>
                              <p className="text-sm text-gray-500">Cost: KES {(req.estimatedCost || 0).toLocaleString()}</p>
                              <p className="text-sm text-gray-600 mt-2">{req.justification}</p>
                              {req.hrApprovedBy && (
                                <p className="text-xs text-gray-400 mt-1">HR Approved by: {req.hrApprovedBy} on {req.hrApprovedOn}</p>
                              )}
                              {isApproved && req.hosApprovedBy && (
                                <p className="text-xs text-green-600 mt-1">✅ Approved by HOS: {req.hosApprovedBy} on {req.hosApprovedOn}</p>
                              )}
                              {isReviewed && req.reviewComment && (
                                <div className="mt-2 p-3 bg-yellow-100 border border-yellow-300 rounded-lg">
                                  <p className="text-xs font-semibold text-yellow-800">📝 Review Request from HOS:</p>
                                  <p className="text-sm text-yellow-900 mt-1">{req.reviewComment}</p>
                                  {req.reviewedBy && (
                                    <p className="text-xs text-yellow-600 mt-1">Requested by: {req.reviewedBy} on {req.reviewedOn}</p>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2 ml-4 flex-shrink-0">
                              {isPending && <span className="text-xs text-gray-500">HR decision pending</span>}
                              {isApproved && (
                                <span className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
                                  <CheckCircle className="w-4 h-4" />
                                  Approved
                                </span>
                              )}
                              {isReviewed && (
                                <div className="flex flex-col items-end gap-1">
                                  <span className="flex items-center gap-1 px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded-lg text-sm font-medium">
                                    <RefreshCw className="w-4 h-4" />
                                    Awaiting Resubmission
                                  </span>
                                  <span className="text-xs text-yellow-500">Employee notified</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">Completed Programs</h3>
                {hosCompleted.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">No completed programs yet</div>
                ) : (
                  <div className="space-y-3">
                    {hosCompleted.map((item: any) => (
                      <div
                        key={item.id}
                        className="bg-gray-50 rounded-lg p-4 border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <h4 className="font-semibold text-gray-900">{item.programTitle}</h4>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">Completed on {item.completedDate}</p>
                          <p className="text-sm text-gray-500">Score: {item.score}%</p>
                          <p className="text-sm text-[#b22698] mt-1">
                            <span className="font-medium">Remarks:</span> {item.remarks || 'Good performance'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setSelectedCompleted(item);
                              setShowReactionModal(true);
                            }}
                            className="text-sm text-[#b22698] hover:underline"
                          >
                            Give Feedback
                          </button>
                          <button
                            onClick={() => {
                              setSelectedCompleted(item);
                              setShowCertificateUpload(true);
                            }}
                            className="text-sm text-[#b22698] hover:underline"
                          >
                            Upload Certificate
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">My Training Requests</h3>
                {myRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="w-12 h-12 mx-auto text-gray-300 mb-2" />
                    <p>No training requests submitted yet</p>
                    <p className="text-xs text-gray-400 mt-1">Click "Request Training" to submit your first request</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {myRequests.map((req: TrainingRequest) => (
                      <div key={req.id} className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="font-semibold text-gray-900">{req.courseRequested}</h4>
                            <p className="text-sm text-gray-500">{req.trainingProvider} - {req.trainingMode}</p>
                            <p className="text-xs text-gray-400">ID: {req.id}</p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${
                              req.status === 'HOS Approved' || req.status === 'Finance Approved'
                                ? 'bg-green-100 text-green-700'
                                : req.status === 'Rejected'
                                ? 'bg-red-100 text-red-700'
                                : req.status === 'HOS Review Requested'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {req.status === 'HOS Review Requested' ? 'Review Requested' : req.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                          {formatDateOnly(req.preferredStartDate)} to {formatDateOnly(req.preferredEndDate)} | KES {(req.estimatedCost || 0).toLocaleString()}
                        </p>
                        {req.reviewComment && req.status === 'HOS Review Requested' && (
                          <div className="mt-2 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                            <p className="text-xs font-semibold text-yellow-800">📝 Review Comment from HOS:</p>
                            <p className="text-sm text-yellow-700 mt-1">{req.reviewComment}</p>
                            {req.reviewedBy && (
                              <p className="text-xs text-yellow-500 mt-1">Requested by: {req.reviewedBy} on {req.reviewedOn}</p>
                            )}
                            <p className="text-xs text-yellow-600 mt-2 italic">Please review and resubmit with changes.</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Request Training Modal */}
        {showRequestModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-gray-100" style={{ background: '#b22698' }}>
                <h2 className="text-xl font-bold text-white">New Training Request</h2>
              </div>
              <div className="p-6 space-y-4">
                {formErrors.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <p className="text-sm font-medium text-red-700">Please fill in all required fields:</p>
                    </div>
                    <ul className="mt-1 ml-6 list-disc text-sm text-red-600">
                      {formErrors.map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={trainingForm.courseName}
                    onChange={(e) => setTrainingForm({ ...trainingForm, courseName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Training Provider <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={trainingForm.provider}
                    onChange={(e) => setTrainingForm({ ...trainingForm, provider: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Training Mode <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-3 flex-wrap">
                    {['Physical (In Person)', 'Virtual (Online)', 'Hybrid (Both)'].map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setTrainingForm({ ...trainingForm, mode })}
                        className={`px-4 py-2 rounded-lg text-sm border transition-colors whitespace-nowrap ${
                          trainingForm.mode === mode
                            ? 'border-[#b22698] bg-[#b22698]/10 text-[#b22698]'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Registration Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={trainingForm.regNumber}
                    onChange={(e) => setTrainingForm({ ...trainingForm, regNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={trainingForm.email}
                    onChange={(e) => setTrainingForm({ ...trainingForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                    placeholder="your.email@uwezo.go.ke"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Estimated Cost (KES) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={trainingForm.cost}
                    onChange={(e) => setTrainingForm({ ...trainingForm, cost: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={trainingForm.startDate}
                      onChange={(e) => setTrainingForm({ ...trainingForm, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={trainingForm.endDate}
                      onChange={(e) => setTrainingForm({ ...trainingForm, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Proforma Invoice (PDF) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setTrainingForm({ ...trainingForm, proformaInvoice: e.target.files?.[0] || null })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Admission Letter (PDF) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => setTrainingForm({ ...trainingForm, admissionLetter: e.target.files?.[0] || null })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Justification <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={trainingForm.justification}
                    onChange={(e) => setTrainingForm({ ...trainingForm, justification: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expected Outcomes <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={trainingForm.expectedOutcomes}
                    onChange={(e) => setTrainingForm({ ...trainingForm, expectedOutcomes: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="previousTraining"
                    checked={trainingForm.previousTraining}
                    onChange={(e) => setTrainingForm({ ...trainingForm, previousTraining: e.target.checked })}
                    className="w-4 h-4 rounded border-gray-300 text-[#b22698] focus:ring-[#b22698]"
                  />
                  <label htmlFor="previousTraining" className="text-sm text-gray-700">
                    Have you attended similar training before?
                  </label>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowRequestModal(false);
                    setFormErrors([]);
                  }}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRequestSubmit}
                  disabled={isSubmitting}
                  className={`px-4 py-2 bg-[#b22698] text-white rounded-lg hover:bg-[#9a1f84] ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Review Modal */}
        {showReviewModal && selectedReviewRequest && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-lg w-full">
              <div className="px-6 py-4 border-b border-gray-100" style={{ background: '#b22698' }}>
                <h2 className="text-xl font-bold text-white">Request Review</h2>
                <p className="text-pink-200 text-sm">The employee will see your comments and resubmit</p>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="font-semibold text-gray-900">{selectedReviewRequest.courseRequested}</p>
                  <p className="text-sm text-gray-500">{selectedReviewRequest.employeeName} • {selectedReviewRequest.dept}</p>
                  <p className="text-sm text-gray-500">Cost: KES {(selectedReviewRequest.estimatedCost || 0).toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Review Comments <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={4}
                    placeholder="Please provide specific feedback on what needs to be reviewed or changed. The employee will see this comment and resubmit with changes."
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22698]"
                  />
                  <p className="text-xs text-gray-400 mt-1">This comment will be sent to the employee and HR.</p>
                </div>
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowReviewModal(false);
                    setSelectedReviewRequest(null);
                    setReviewComment('');
                  }}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={submitHOSReview}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600"
                >
                  Send Review Request
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reaction Modal */}
        {showReactionModal && selectedCompleted && (
          <ReactionSurveyModalPlaceholder
            program={selectedCompleted}
            employeeName={user?.name || 'Employee'}
            onClose={() => setShowReactionModal(false)}
            onSubmit={handleReactionSubmit}
          />
        )}

        {/* Certificate Upload Modal */}
        {showCertificateUpload && selectedCompleted && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl max-w-lg w-full">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900">Upload Certificate</h2>
                <p className="text-gray-500">{selectedCompleted.programTitle}</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Certificate (PDF/Image)</label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                  />
                </div>
                {certificateFile && (
                  <div className="flex items-center gap-2 text-sm text-green-600">
                    <CheckCircle className="w-4 h-4" />
                    <span>{certificateFile.name}</span>
                  </div>
                )}
              </div>
              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowCertificateUpload(false);
                    setCertificateFile(null);
                  }}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCertificateUpload}
                  disabled={!certificateFile}
                  className="px-4 py-2 bg-[#b22698] text-white rounded-lg hover:bg-[#9a1f84] disabled:opacity-50"
                >
                  Upload
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Program Detail Modal */}
      {selectedProgram && (
        <ProgramViewModal program={selectedProgram} onClose={() => setSelectedProgram(null)} />
      )}
    </HOSLayout>
  );
}
