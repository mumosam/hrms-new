import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const own = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email || '' }] } });
    const role = actor.role?.toLowerCase();
    let where: any = {};
    if (['employee', 'intern'].includes(role || '')) {
      if (!own) return NextResponse.json([]);
      where.employeeId = own.id;
    } else if (employeeId) {
      const target = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] } });
      if (!target) return NextResponse.json([]);
      if (role === 'hod' && target.dept !== actor.dept) return NextResponse.json({ error: 'Staff member not found in your department.' }, { status: 404 });
      where.employeeId = target.id;
    } else if (role === 'hod') {
      const employees = await prisma.employee.findMany({ where: { dept: actor.dept || '' }, select: { id: true, employeeNumber: true } });
      where.employeeId = { in: employees.flatMap(employee => [employee.id, employee.employeeNumber]) };
    }
    else if (!['hr', 'admin'].includes(role || '')) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    const appraisals = await prisma.appraisal.findMany({
      where,
      orderBy: { period: 'desc' }
    });
    
    return NextResponse.json(appraisals);
  } catch (error) {
    console.error('Error fetching appraisals:', error);
    return NextResponse.json({ error: 'Failed to fetch appraisals' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (actor.role?.toLowerCase() !== 'hod') return NextResponse.json({ error: 'Only an HOD can submit staff appraisals.' }, { status: 403 });
  const body = await request.json();
  const submission = await prisma.performanceSubmission.findUnique({ where: { id: String(body.submissionId || '') }, include: { employee: true } });
  if (!submission || submission.employee.dept !== actor.dept || submission.employee.isIntern) return NextResponse.json({ error: 'Employee performance report not found in your department.' }, { status: 404 });
  if (!['ReportApproved', 'ApprovedToHR'].includes(submission.status)) return NextResponse.json({ error: 'Only a verified post-work report can be appraised.' }, { status: 409 });
  const supervisorScore = Number(body.supervisorScore ?? body.overallRating);
  const agreedScore = Number(body.agreedScore);
  if (!Number.isFinite(supervisorScore) || supervisorScore < 0 || supervisorScore > 100 || !Number.isFinite(agreedScore) || agreedScore < 0 || agreedScore > 100 || !String(body.hodComments || '').trim() || !String(body.hrRecommendation || '').trim()) return NextResponse.json({ error: 'Enter the supervisor score and agreed score (0–100), HOD comments and recommendation.' }, { status: 400 });
  const selfAppraisal = await prisma.appraisal.findFirst({ where: { employeeId: submission.employeeId, status: 'AppraiseeEvaluationSubmitted' }, orderBy: { submittedDate: 'desc' } });
  if (!selfAppraisal) return NextResponse.json({ error: 'The submitted appraisee self-evaluation was not found. Ask the employee to submit it before grading.' }, { status: 409 });
  const appraisal = await prisma.appraisal.update({ where: { id: selfAppraisal.id }, data: { status: 'AwaitingApplicantAcknowledgement', supervisorScore, agreedScore, overallRating: supervisorScore, overallScore: Math.round(supervisorScore), supervisor: actor.name, hodComments: String(body.hodComments).trim(), hrRecommendation: String(body.hrRecommendation).trim(), submittedDate: new Date(), appraiseeAcknowledgedAt: null, appraiseeDisagrees: false, appraiseeDisagreement: null } });
  await prisma.performanceSubmission.update({ where: { id: submission.id }, data: { status: 'AwaitingApplicantAcknowledgement', reviewedBy: actor.name, reviewedAt: new Date() } });
  try {
    const applicant = await prisma.user.findFirst({ where: { OR: [{ employeeId: submission.employee.employeeNumber }, { email: submission.employee.email }] }, select: { id: true } });
    if (applicant) await prisma.notification.create({ data: { userId: applicant.id, title: 'Performance evaluation ready for acknowledgement', message: 'Your HOD entered the supervisor and agreed scores. Review the evaluation and acknowledge it or record your disagreement before countersigning.', type: 'performance', link: '/employee/performance', referenceId: appraisal.id, referenceType: 'appraisal' } });
    await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: 'Please acknowledge your performance evaluation', message: 'Your HOD entered the supervisor and agreed scores. Review the evaluation and acknowledge it or record your disagreement before countersigning.', link: '/employee/performance' });
  } catch (error) { console.error('Employee appraisal notification failed:', error); }
  return NextResponse.json(appraisal, { status: 200 });
}
