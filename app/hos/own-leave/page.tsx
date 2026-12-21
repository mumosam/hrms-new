'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import HOSLayout from '../../../components/HOSLayout';
import { useAuth } from '../../../lib/authContext';
import { useLeaveStore } from '../../../lib/leaveStore';
import {
  LEAVE_POLICIES, LeaveRequest,
  getMinStartDate, calculateLeaveDays, getAvailableLeaveTypes, computeEmployeeBalance
} from '../../hr/leave/leaveData';
import LeaveApplicationViewModal from '../../hr/leave/LeaveApplicationViewModal';
import { downloadLeaveComputationForm, downloadLeaveComputationSummaryForm } from '../../../lib/leaveComputationForm';
import { formatDateOnly } from '../../../lib/dateOnly';
import SignaturePad from '../../../components/SignaturePad';

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = {
  Pending: { color: '#d97706', bg: '#fef3c7' },
  'Pending Review': { color: '#7c3aed', bg: '#ede9fe' },
  'HOD Approved': { color: '#2563eb', bg: '#dbeafe' },
  'HOS Approved': { color: '#059669', bg: '#d1fae5' },
  Approved: { color: '#16a34a', bg: '#dcfce7' },
  Rejected: { color: '#dc2626', bg: '#fee2e2' },
  Cancelled: { color: '#6b7280', bg: '#f3f4f6' },
};

const BRAND = '#B22698';

export default function HOSOwnLeavePage() {
  const { user } = useAuth();
  const leaveStore = useLeaveStore();
  const requests = leaveStore?.requests || [];
  const updateRequests = leaveStore?.updateRequests;
  const refreshRequests = leaveStore?.refreshRequests;

  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState('');
  const [form, setForm] = useState({ type: 'Annual', startDate: '', endDate: '', reason: '', reliever: '', relieverOther: '' });
  const [departmentPeople, setDepartmentPeople] = useState<any[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>();
  const [docFile, setDocFile] = useState('');
  const [applicantSignature, setApplicantSignature] = useState('');
  const [viewAppForm, setViewAppForm] = useState<LeaveRequest | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const dept = user?.dept || 'Secretariat';
    fetch(`/api/employees?dept=${encodeURIComponent(dept)}`).then(r => r.ok ? r.json() : []).then(rows => setDepartmentPeople(Array.isArray(rows) ? rows.filter(person => person.employeeNumber !== user?.employeeId && person.email !== user?.email) : [])).catch(() => setDepartmentPeople([]));
  }, [user?.dept, user?.employeeId]);

  // 🔥 Ref for duplicate prevention
  const submitLockRef = useRef(false);
  const submittedIdsRef = useRef<Set<string>>(new Set());
  
  // 🔥 CRITICAL FIX: Track if we've already loaded
  const hasLoadedRef = useRef(false);
  // 🔥 Track if component is mounted
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    if (!hasLoadedRef.current && refreshRequests) {
      hasLoadedRef.current = true;
      refreshRequests()
        .then(() => { if (isMountedRef.current) setIsLoading(false); })
        .catch(() => { if (isMountedRef.current) setIsLoading(false); });
    } else {
      setIsLoading(false);
    }
    return () => { isMountedRef.current = false; };
  }, [refreshRequests]);

  if (!user) return null;

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3500); };
  
  // 🔥 FIX: Get the correct employee ID from user
  const hosId = user.employeeId || user.id || '';
  const userName = user.name || 'HOS User';
  
  // 🔥 IMPROVED: Filter requests that belong to the HOS
  const myRequests = requests.filter((r: LeaveRequest) => {
    if (!r) return false;
    
    // Primary check: employeeId matches (case insensitive)
    if (r.employeeId && r.employeeId.toLowerCase() === hosId.toLowerCase()) {
      return true;
    }
    
    // Secondary check: employee name matches
    if (r.employee && r.employee.toLowerCase() === userName.toLowerCase()) {
      return true;
    }
    
    // Tertiary check: if the request has "Self — HOS" in any approval field
    if (r.hosApprovedBy && r.hosApprovedBy.includes('Self — HOS')) {
      return true;
    }
    
    // Check if employeeId contains the hosId (for UUID cases)
    if (r.employeeId && hosId && (
      r.employeeId.includes(hosId) || 
      hosId.includes(r.employeeId)
    )) {
      return true;
    }
    
    return false;
  });

  // 🔥 Remove duplicates by ID
  const uniqueMyRequests = myRequests.filter((r, index, self) => 
    index === self.findIndex((t) => t.id === r.id)
  );

  // 🔥 Only log but don't re-fetch
  console.log('🔍 HOS Leave Debug:');
  console.log('  hosId:', hosId);
  console.log('  userName:', userName);
  console.log('  Total requests in store:', requests.length);
  console.log('  Filtered requests (unique):', uniqueMyRequests.length);
  console.log('  isLoading:', isLoading);

  const gender = String((user as any).gender || 'Male').toLowerCase() === 'female' ? 'Female' : 'Male';
  const availableTypes = getAvailableLeaveTypes(gender);
  const minStart = getMinStartDate(form.type as any);
  const days = calculateLeaveDays(form?.startDate || '', form?.endDate || '', form.type as any);
  const balance = computeEmployeeBalance(hosId, form.type as any, false, requests);
  const policy = LEAVE_POLICIES.find(p => p.type === form.type);
  const isDocMandatory = ['Sick', 'Maternity', 'Paternity', 'Adoption'].includes(form.type);
  const showDocumentSection = true;
  const showReasonField = form.type !== 'Annual';
  const maxDaysAllowed = policy?.allocationLabel || policy?.caseBased ? 365 : form.type === 'Unpaid' ? 60 : Math.min(balance.remaining || 0, policy?.entitlement || 0);

  // 🔥 Handle submit with API call
  const handleSubmit = async () => {
    // Prevent duplicate submissions
    if (isSubmitting || submitLockRef.current) {
      console.log('⚠️ Submission already in progress, ignoring duplicate click...');
      return;
    }

    const newErrors: Record<string, string> = {};
    if (!form?.startDate) newErrors.startDate = 'Start date required';
    else if (form.type !== 'Sick' && form.startDate < minStart) newErrors.startDate = 'Must be at least 14 days from today';
    if (!form?.endDate) newErrors.endDate = 'End date required';
    else if (form.endDate < form.startDate) newErrors.endDate = 'End date must be after start date';
    else if (!policy?.caseBased && form.type !== 'Unpaid' && days > maxDaysAllowed) newErrors.endDate = `Days requested (${days}) exceed remaining balance (${balance.remaining} days) or entitlement (${policy?.entitlement} days). Max allowed: ${maxDaysAllowed} days.`;
    if (showReasonField && !form?.reason?.trim()) newErrors.reason = 'Reason required';
    if (isDocMandatory && !docFile) newErrors.document = 'Supporting document is mandatory for this leave type';
    if (!applicantSignature) newErrors.signature = 'Please add your signature before submitting the application';
    if (form.reliever === 'Other' && !form.relieverOther.trim()) newErrors.reliever = 'Enter the name of the reliever';
    if (Object.keys(newErrors).length > 0) { setErrors(newErrors); return; }

    // Generate unique ID with timestamp
    const timestamp = Date.now().toString().slice(-6);
    const newId = `LV-${timestamp}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Check if this ID was already submitted
    if (submittedIdsRef.current.has(newId)) {
      console.log(`⚠️ Request ${newId} already submitted, ignoring...`);
      return;
    }

    // Acquire lock
    submitLockRef.current = true;
    setIsSubmitting(true);
    submittedIdsRef.current.add(newId);

    // CRITICAL FIX: Ensure employeeId is correctly set
    const employeeIdToUse = hosId || user.id || user.employeeId || '';
    console.log('📝 Using employeeId:', employeeIdToUse);

    const newReq: LeaveRequest = {
      id: newId,
      employeeId: employeeIdToUse,
      employee: user.name || 'HOS User',
      dept: user.dept || 'Secretariat',
      position: user.position || 'Head of Secretariat',
      employeeType: 'Employee',
      gender: gender as 'Male' | 'Female',
      type: form.type as any,
      startDate: form?.startDate || '',
      endDate: form?.endDate || '',
      days,
      reason: form?.reason || '',
      status: 'HOS Approved',
      submittedOn: new Date().toISOString().split('T')[0],
      hosApprovedBy: `${user.name || 'HOS User'} (Self — HOS)`,
      hosApprovedOn: new Date().toISOString().split('T')[0],
      applicantSignature,
      supportingDocumentName: docFile || undefined,
      hasDocument: !!docFile,
      dutyDelegate: form.reliever === 'Other' ? form.relieverOther.trim() : form.reliever || undefined,
    };

    console.log('📝 Submitting HOS leave request:', newReq);

    try {
      // Save to database via API
      const response = await fetch('/api/leave', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Request-ID': `${newId}-${Date.now()}`,
        },
        body: JSON.stringify(newReq),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ API Error:', errorData);
        
        if (response.status === 409) {
          console.log('⚠️ Duplicate request detected, ignoring...');
          showToast('Request was already submitted successfully.');
        } else {
          showToast('Error submitting leave request. Please try again.');
        }
        
        submitLockRef.current = false;
        setIsSubmitting(false);
        setTimeout(() => {
          submittedIdsRef.current.delete(newId);
        }, 1000);
        return;
      }

      const savedRequest = await response.json();
      console.log('✅ Leave request saved successfully:', savedRequest);

      // Update local store with the saved request
      if (updateRequests) {
        updateRequests((prev: LeaveRequest[]) => {
          if (prev.some((r: LeaveRequest) => r.id === savedRequest.id)) {
            console.log(`⚠️ Request ${savedRequest.id} already in store, updating instead`);
            return prev.map((r: LeaveRequest) => r.id === savedRequest.id ? savedRequest : r);
          }
          console.log(`✅ Adding request ${savedRequest.id} to store`);
          return [savedRequest, ...prev];
        });
      }
      
      // 🔥 Refresh to get the latest data - but don't trigger infinite loop
      setTimeout(async () => {
        if (refreshRequests) {
          // Temporarily allow refresh
          const oldLoaded = hasLoadedRef.current;
          hasLoadedRef.current = false;
          await refreshRequests();
          hasLoadedRef.current = oldLoaded;
          console.log('🔄 Refreshed requests after submission');
        }
      }, 500);

      setShowForm(false);
      setForm({ type: 'Annual', startDate: '', endDate: '', reason: '', reliever: '', relieverOther: '' });
      setDocFile('');
      setApplicantSignature('');
      setErrors({});
      showToast('✅ Request submitted successfully!');
      
    } catch (error) {
      console.error('❌ Error submitting leave request:', error);
      showToast('Error submitting leave request. Please try again.');
    } finally {
      setTimeout(() => {
        submitLockRef.current = false;
        setIsSubmitting(false);
        setTimeout(() => {
          submittedIdsRef.current.delete(newId);
          console.log(`🔓 Request ${newId} removed from submitted set, lock released`);
        }, 1000);
      }, 2000);
    }
  };

  if (isLoading) {
    return (
      <HOSLayout title="My Leave">
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-500">Loading your leave requests...</p>
          </div>
        </div>
      </HOSLayout>
    );
  }

  return (
    <HOSLayout title="My Leave">
      {toast && (
        <div className="fixed top-20 right-6 z-[100] text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2" style={{ background: BRAND }}>
          <i className="ri-checkbox-circle-line"></i><span className="text-sm font-medium">{toast}</span>
        </div>
      )}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-800">My Leave Requests</h2>
            <p className="text-sm text-gray-500">Your own requests go directly to HR (bypassing HOD and HOS steps)</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 text-white px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap"
            style={{ background: BRAND }}>
            <i className="ri-add-line"></i> New Request
          </button>
        </div>

        {showForm && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 mb-4">New Leave Request</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Leave Type</label>
                <select value={form?.type || 'Annual'} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none pr-8 cursor-pointer">
                  {availableTypes.map(t => {
                    const p = LEAVE_POLICIES.find(pp => pp.type === t);
                    return <option key={t} value={t}>{p?.label || t}</option>;
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Start Date (min: {minStart})</label>
                <input type="date" min={minStart} value={form?.startDate || ''} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none" />
                {errors?.startDate && <p className="text-xs text-red-500 mt-1">{errors.startDate}</p>}
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">End Date</label>
                <input type="date" min={form?.startDate || minStart}
                  value={form?.endDate || ''} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none" />
                {errors?.endDate && <p className="text-xs text-red-500 mt-1">{errors.endDate}</p>}
                {days > 0 && <p className="text-xs text-green-600 mt-1">{days} day(s)</p>}
                {days > maxDaysAllowed && <p className="text-xs text-red-500 mt-1">Maximum allowed: {maxDaysAllowed} days (remaining: {balance?.remaining}, entitlement: {policy?.entitlement})</p>}
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Reliever</label>
                <select value={form.reliever} onChange={e => setForm(f => ({ ...f, reliever: e.target.value, relieverOther: '' }))} className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm">
                  <option value="">No reliever</option>{departmentPeople.map((person, index) => <option key={person.id || index} value={person.fullName}>{person.fullName}</option>)}<option value="Other">Other (enter name)</option>
                </select>
                {form.reliever === 'Other' && <input value={form.relieverOther} onChange={e => setForm(f => ({ ...f, relieverOther: e.target.value }))} placeholder="Reliever name" className="mt-2 w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm" />}
                {errors?.reliever && <p className="mt-1 text-xs text-red-600">{errors.reliever}</p>}
                <p className="mt-1 text-xs text-gray-500">Choose a colleague from your department to cover your duties.</p>
              </div>
              {showReasonField && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Reason</label>
                  <textarea value={form?.reason || ''} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={3}
                    placeholder="State your reason..." className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none resize-none" />
                  {errors?.reason && <p className="text-xs text-red-500 mt-1">{errors.reason}</p>}
                </div>
              )}
              {showDocumentSection && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Supporting Document <span className="text-red-500">*</span>
                  </label>
                  <label className={`border-2 border-dashed rounded-xl p-4 text-center hover:border-purple-300 transition-colors cursor-pointer block ${isDocMandatory && !docFile ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
                    <div className="w-8 h-8 flex items-center justify-center mx-auto mb-1">
                      <i className="ri-upload-cloud-2-line text-2xl text-gray-400"></i>
                    </div>
                    <p className="text-xs text-gray-500">PDF, JPG, PNG up to 10MB</p>
                    <input type="file" accept=".pdf,.jpg,.png" className="hidden" onChange={e => setDocFile(e.target.files?.[0]?.name || '')} />
                  </label>
                  {docFile && <p className="text-xs text-green-600 mt-1"><i className="ri-check-line mr-1"></i>{docFile}</p>}
                  {errors?.document && <p className="text-xs text-red-500 mt-1">{errors.document}</p>}
                  {isDocMandatory && !docFile && <p className="text-xs text-red-500 mt-1">Sick and Maternity leave require supporting documents</p>}
                </div>
              )}
              <div className="md:col-span-2"><SignaturePad label="Applicant signature" value={applicantSignature} onChange={setApplicantSignature} /></div>
              {errors?.signature && <p className="md:col-span-2 text-xs text-red-600">{errors.signature}</p>}
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setShowForm(false)}
                className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 cursor-pointer whitespace-nowrap">Cancel</button>
              <button onClick={handleSubmit} disabled={isSubmitting}
                className={`px-5 py-2.5 text-white rounded-xl text-sm font-semibold cursor-pointer whitespace-nowrap ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                style={{ background: BRAND }}>
                {isSubmitting ? 'Submitting...' : 'Submit to HR'}
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100"><h3 className="font-semibold text-gray-700">My Leave History</h3></div>
          {uniqueMyRequests.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <i className="ri-calendar-line text-4xl block mb-2"></i>
              <p className="text-sm">No leave requests yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase">Type</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Period</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Days</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {uniqueMyRequests.filter(Boolean).map((r: LeaveRequest) => {
                    const st = STATUS_CONFIG[r?.status] || STATUS_CONFIG['Pending'];
                    const policy = LEAVE_POLICIES.find(p => p.type === r?.type);
                    return (
                      <tr key={r?.id || Math.random()} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="px-5 py-3 font-medium text-gray-700">{policy?.label}</td>
                        <td className="px-4 py-3 text-xs text-gray-600">{formatDateOnly(r?.startDate)} to {formatDateOnly(r?.endDate)}</td>
                        <td className="px-4 py-3 text-center font-bold text-gray-800">{r?.days || 0}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
                            style={{ color: st.color, background: st.bg }}>{r.status}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => setViewAppForm(r)} title="View Application Form"
                              className="w-7 h-7 flex items-center justify-center rounded-lg bg-blue-50 text-blue-500 hover:bg-blue-100 cursor-pointer">
                              <i className="ri-eye-line text-sm"></i>
                            </button>
                            {(r.status === 'Approved' || r.status === 'HOS Approved') && (
                              <>
                                <button onClick={() => downloadLeaveComputationForm(r)} title="Download Leave Application Form"
                                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer text-xs font-medium whitespace-nowrap">
                                  <i className="ri-file-text-line"></i> Application Form
                                </button>
                                <button onClick={() => void downloadLeaveComputationSummaryForm(r, requests, r.employee)} title="Download Leave Computation Form"
                                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 cursor-pointer text-xs font-medium whitespace-nowrap">
                                  <i className="ri-calculator-line"></i> Computation Form
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {viewAppForm && (
        <LeaveApplicationViewModal
          request={viewAppForm}
          allRequests={requests}
          stage={viewAppForm.status === 'Approved' ? 'full' : viewAppForm.status === 'HOS Approved' ? 'part2' : 'part1'}
          hodName={viewAppForm.hodApprovedBy?.split('(')[0]?.trim()}
          hosName={user.name || 'HOS User'}
          onClose={() => setViewAppForm(null)}
        />
      )}
    </HOSLayout>
  );
}
