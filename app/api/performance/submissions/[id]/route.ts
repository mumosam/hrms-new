import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor, isSupervisedByHos, performanceHome } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const submission = await prisma.performanceSubmission.findUnique({ where: { id }, include: { employee: true } });
  if (!submission) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  if (['hr', 'admin'].includes(actor.role?.toLowerCase() || '') && body.action === 'hr-approve') {
    if (!['AppraisalSubmittedToHR', 'InternAppraisalSubmitted'].includes(submission.status)) return NextResponse.json({ error: 'This appraisal is not awaiting HR approval.' }, { status: 409 });
    const updated = await prisma.performanceSubmission.update({ where: { id }, data: { status: 'ApprovedByHR', reviewedBy: actor.name, reviewedAt: new Date(), approvedAt: new Date() } });
    if (submission.stage === 'report') {
      const approvedPlan = await prisma.performanceSubmission.findFirst({ where: { employeeId: submission.employeeId, stage: 'planning', status: 'PlanningApproved' }, orderBy: { updatedAt: 'desc' } });
      if (approvedPlan) await prisma.performanceSubmission.update({ where: { id: approvedPlan.id }, data: { status: 'Completed' } });
    }
    if (!submission.employee.isIntern) {
      const appraisal = await prisma.appraisal.findFirst({ where: { employeeId: submission.employeeId, status: 'SubmittedToHR' }, orderBy: { submittedDate: 'desc' } });
      if (appraisal) await prisma.appraisal.update({ where: { id: appraisal.id }, data: { status: 'ApprovedByHR' } });
    }
    try {
      const applicant = await prisma.user.findFirst({ where: { OR: [{ employeeId: submission.employee.employeeNumber }, { email: submission.employee.email }] }, select: { id: true } });
      if (applicant) await prisma.notification.create({ data: { userId: applicant.id, title: 'Performance appraisal approved', message: 'HR approved your final performance appraisal. View or download your record in Personal Appraisal Records.', type: 'performance', link: submission.employee.isIntern ? '/intern/performance' : '/employee/performance', referenceId: submission.id, referenceType: 'performance_submission' } });
      await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: 'Performance appraisal approved by HR', message: 'Your performance appraisal has received final HR approval and is available in your appraisal records.', link: submission.employee.isIntern ? '/intern/performance' : '/employee/performance' });
    } catch (error) { console.error('Performance HR approval notification failed:', error); }
    return NextResponse.json(updated);
  }
  if (actor.role?.toLowerCase() === 'hos' && ['approve', 'request-review'].includes(body.action)) {
    if (!['SubmittedToHOS', 'ReviewRequested'].includes(submission.status)) return NextResponse.json({ error: 'This submission is not awaiting Head of Secretariat review.' }, { status: 409 });
    const subject = await prisma.user.findFirst({ where: { OR: [{ employeeId: submission.employee.employeeNumber }, { employeeId: submission.employee.id }, { email: submission.employee.email }] }, select: { role: true } });
    if (!isSupervisedByHos(subject?.role)) return NextResponse.json({ error: 'The Head of Secretariat reviews HOD and HR performance only.' }, { status: 403 });
    if (body.action === 'request-review') {
      if (!String(body.comment || '').trim()) return NextResponse.json({ error: 'A review note is required.' }, { status: 400 });
      const updated = await prisma.performanceSubmission.update({ where: { id }, data: { status: 'ReviewRequested', reviewedBy: actor.name, reviewedAt: new Date(), reviewComment: String(body.comment).trim() } });
      const link = performanceHome(subject?.role, submission.employee.isIntern);
      await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: 'Performance review requested', message: `${actor.name} requested changes to your ${submission.stage === 'planning' ? 'performance plan' : 'performance report'}. Review note: ${String(body.comment).trim()}`, link });
      return NextResponse.json(updated);
    }
    const nextStatus = submission.stage === 'planning' ? 'PlanningApproved' : 'ReportApproved';
    const updated = await prisma.performanceSubmission.update({ where: { id }, data: { status: nextStatus, reviewedBy: actor.name, reviewedAt: new Date(), approvedAt: new Date(), reviewComment: null } });
    await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: submission.stage === 'planning' ? 'Performance plan approved by HOS' : 'Performance report approved by HOS', message: submission.stage === 'planning' ? `${actor.name} approved your performance plan.` : `${actor.name} verified your performance report.`, link: performanceHome(subject?.role, submission.employee.isIntern) });
    return NextResponse.json(updated);
  }
  if (actor.role?.toLowerCase() !== 'hod') return NextResponse.json({ error: 'Only the department HOD can review staff submissions.' }, { status: 403 });
  if (submission.employee.dept !== actor.dept) return NextResponse.json({ error: 'Submission not found in your department.' }, { status: 404 });
  if (body.action === 'request-review') {
    if (!['planning', 'report'].includes(submission.stage) || !['SubmittedToHOD', 'ReviewRequested'].includes(submission.status)) return NextResponse.json({ error: 'This submission is not awaiting HOD review.' }, { status: 409 });
    if (!String(body.comment || '').trim()) return NextResponse.json({ error: 'A review note is required.' }, { status: 400 });
    const updated = await prisma.performanceSubmission.update({ where: { id }, data: { status: 'ReviewRequested', reviewedBy: actor.name, reviewedAt: new Date(), reviewComment: String(body.comment).trim() } });
    try {
      const employeeUser = await prisma.user.findFirst({ where: { OR: [{ employeeId: submission.employee.employeeNumber }, { email: submission.employee.email }] } });
      if (employeeUser) await prisma.notification.create({ data: { userId: employeeUser.id, title: 'Performance review requested', message: `${actor.name} requested changes to your ${submission.stage === 'planning' ? 'workplan' : 'performance report'}.`, type: 'performance', link: submission.employee.isIntern ? '/intern/performance' : '/employee/performance', referenceId: submission.id, referenceType: 'performance_submission' } });
      await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: 'Performance review requested', message: `${actor.name} requested changes to your ${submission.stage === 'planning' ? 'workplan' : 'performance report'}.${String(body.comment || '').trim() ? ` Review note: ${String(body.comment).trim()}` : ''}`, link: submission.employee.isIntern ? '/intern/performance' : '/employee/performance' });
    } catch (error) { console.error('Performance review notification failed:', error); }
    return NextResponse.json(updated);
  }
  if (body.action === 'approve') {
    if (!['planning', 'report'].includes(submission.stage) || !['SubmittedToHOD', 'ReviewRequested'].includes(submission.status)) {
      return NextResponse.json({ error: 'This submission is not awaiting HOD approval.' }, { status: 409 });
    }
    if (submission.stage === 'report') {
      const approvedPlan = await prisma.performanceSubmission.findFirst({ where: { employeeId: submission.employeeId, stage: 'planning', status: 'PlanningApproved' }, orderBy: { updatedAt: 'desc' } });
      if (!approvedPlan) return NextResponse.json({ error: 'Approve the staff member’s workplan before reviewing their performance report.' }, { status: 409 });
    }
    const nextStatus = submission.stage === 'planning' ? 'PlanningApproved' : 'ReportApproved';
    const updated = await prisma.performanceSubmission.update({ where: { id }, data: { status: nextStatus, reviewedBy: actor.name, reviewedAt: new Date(), approvedAt: new Date(), reviewComment: null } });
    try {
      await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: submission.stage === 'planning' ? 'Workplan approved by HOD' : 'Performance report approved by HOD', message: submission.stage === 'planning' ? `${actor.name} approved your workplan. You may now begin the approved work.` : `${actor.name} verified your performance report. It is now ready for HOD appraisal.`, link: submission.employee.isIntern ? '/intern/performance' : '/employee/performance' });
    } catch (error) { console.error('Performance approval notification failed:', error); }
    return NextResponse.json(updated);
  }
  return NextResponse.json({ error: 'Invalid review action.' }, { status: 400 });
  } catch (error) {
    console.error('Performance submission review failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not update performance submission.' }, { status: 500 });
  }
}
