'use client';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/authContext';

export default function PerformanceSubmissionControl({ stage = 'report', reportReady = true }: { stage?: 'planning' | 'report'; reportReady?: boolean }) {
  const { user } = useAuth();
  const [submission, setSubmission] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const load = useCallback(async () => {
    const response = await fetch(['hod', 'hr'].includes(user?.role?.toLowerCase() || '') ? '/api/performance/submissions?mine=1' : '/api/performance/submissions');
    if (response.ok) { const rows = await response.json(); setSubmission(rows.find((row: any) => row.stage === stage) || null); }
  }, [user?.role, stage]);
  useEffect(() => { void load(); }, [load]);
  if (!user) return null;
  const supervisorTitle = ['hod', 'hr'].includes(user.role?.toLowerCase() || '') ? 'HOS' : 'HOD';
  return <div className="mt-8 border-t border-gray-200 pt-6">
    {submission?.status === 'PlanningApproved' && <div className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-800">Your workplan has been approved. You may begin the approved work.</div>}
    {submission?.status === 'ReportApproved' && <div className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-800">Your performance report has been verified by your {supervisorTitle}.</div>}
    {['AppraisalSubmittedToHR', 'InternAppraisalSubmitted'].includes(submission?.status) && <div className="mb-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">Your HOD appraisal has been submitted to HR for final verification and approval.</div>}
    {submission?.status === 'ApprovedByHR' && <div className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-800">Your final appraisal has been approved by HR and is available in your Personal Appraisal Records.</div>}
    {submission?.status === 'SubmittedToHR' && <div className="mb-4 rounded-xl bg-green-50 p-4 text-sm text-green-800">Your appraisal has been submitted to HR for final approval.</div>}
    {submission?.status === 'SubmittedToHOS' && <div className="mb-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">Your performance is awaiting Head of Secretariat review.</div>}
    {(submission?.status === 'SubmittedToHOD') && <div className="mb-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">Your performance is awaiting HOD review.</div>}
    {message && <p role="status" className="mb-3 text-sm text-purple-700">{message}</p>}
    <p className="text-sm text-gray-600">Your {supervisorTitle} is notified when you save. You do not submit this performance separately.</p>
  </div>;
}

export function PerformanceReviewFeedback() {
  const { user } = useAuth();
  const [submission, setSubmission] = useState<any>(null);
  useEffect(() => {
    if (!user) return;
    fetch(['hod', 'hr'].includes(user.role?.toLowerCase() || '') ? '/api/performance/submissions?mine=1' : '/api/performance/submissions').then(async response => {
      if (!response.ok) return null;
      const rows = await response.json();
      return Array.isArray(rows) ? rows.find((row: any) => row.status === 'ReviewRequested') || null : null;
    }).then(setSubmission).catch(() => setSubmission(null));
  }, [user?.id]);
  if (!submission) return null;
  const supervisorTitle = ['hod', 'hr'].includes(user?.role?.toLowerCase() || '') ? 'Head of Secretariat' : 'HOD';
  return <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-semibold text-amber-900">Your {supervisorTitle} requested a performance review</p><p className="mt-1 whitespace-pre-wrap text-sm text-amber-800">{submission.reviewComment || 'Please review and update your performance submission.'}</p><p className="mt-2 text-xs text-amber-700">Update the requested {submission.stage === 'planning' ? 'performance plan' : 'performance report'}, then resubmit to your {supervisorTitle}.</p></div>;
}
