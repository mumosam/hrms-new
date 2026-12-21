import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const role = actor.role?.toLowerCase();
  let where: any = {};
  if (role === 'intern' || role === 'employee') {
    const employee = await findPerformanceEmployee(actor);
    if (!employee) return NextResponse.json([]);
    where.employeeId = employee.id;
    where.performanceSubmission = { status: { in: ['AwaitingApplicantAcknowledgement', 'AwaitingCountersignature', 'AppraisalSubmittedToHR', 'InternAppraisalSubmitted', 'ApprovedByHR'] } };
  } else if (role === 'hod') where = { employee: { dept: actor.dept } };
  else if (!['hr', 'admin'].includes(role)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  const records = await prisma.internAppraisal.findMany({ where, include: { employee: { select: { fullName: true, employeeNumber: true, nationalId: true, dept: true, position: true } }, performanceSubmission: true }, orderBy: { submittedAt: 'desc' } });
  return NextResponse.json(records);
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (actor.role?.toLowerCase() !== 'hod') return NextResponse.json({ error: 'Only an HOD can submit an internship appraisal.' }, { status: 403 });
  const body = await request.json();
  if (!body.submissionId || !body.formData) return NextResponse.json({ error: 'Appraisal submission details are required.' }, { status: 400 });
  if (!String(body.formData.actionRecommendations || '').trim() || !String(body.formData.supervisorSignature || '').startsWith('data:image/')) return NextResponse.json({ error: 'Complete the HOD recommendation and signature before submitting the intern appraisal.' }, { status: 400 });
  const submission = await prisma.performanceSubmission.findUnique({ where: { id: body.submissionId }, include: { employee: true } });
  if (!submission || submission.employee.dept !== actor.dept || !submission.employee.isIntern) return NextResponse.json({ error: 'Intern performance submission not found.' }, { status: 404 });
  if (!['ReportApproved', 'ApprovedToHR'].includes(submission.status)) return NextResponse.json({ error: 'Verify the intern performance report before appraising.' }, { status: 409 });
  const supervisorForm = { ...body.formData, hrName: '', hrSignature: '', hrDate: '' };
  const appraisal = await prisma.internAppraisal.upsert({
    where: { performanceSubmissionId: submission.id },
    create: { performanceSubmissionId: submission.id, employeeId: submission.employeeId, submittedBy: actor.name, formData: JSON.stringify(supervisorForm), status: 'AwaitingApplicantAcknowledgement' },
    update: { submittedBy: actor.name, formData: JSON.stringify(supervisorForm), submittedAt: new Date(), status: 'AwaitingApplicantAcknowledgement' },
  });
  await prisma.performanceSubmission.update({ where: { id: submission.id }, data: { status: 'AwaitingApplicantAcknowledgement' } });
  try {
    const hrUsers = await prisma.user.findMany({ where: { role: { in: ['hr', 'HR', 'admin'] }, isActive: true }, select: { id: true } });
    const intern = await prisma.user.findFirst({ where: { OR: [{ employeeId: submission.employee.employeeNumber }, { email: submission.employee.email }] }, select: { id: true } });
    const recipients = [...hrUsers, ...(intern ? [intern] : [])].filter((u, i, all) => all.findIndex(x => x.id === u.id) === i);
    if (recipients.length) await prisma.notification.createMany({ data: recipients.map(u => ({ userId: u.id, title: u.id === intern?.id ? 'Intern evaluation ready for acknowledgement' : 'Intern appraisal awaiting acknowledgement', message: u.id === intern?.id ? 'Your supervisor completed your evaluation. Review it and acknowledge the agreed score or record a disagreement before countersigning.' : `${submission.employee.fullName}'s appraisal is awaiting applicant acknowledgement.`, type: 'performance', link: u.id === intern?.id ? '/intern/appraisals' : '/hr/performance', referenceId: appraisal.id, referenceType: 'intern_appraisal' })) });
  } catch (error) { console.error('Unable to notify appraisal recipients:', error); }
  try { await sendApplicantWorkflowEmail({ employeeId: submission.employeeId, fallbackEmail: submission.employee.email, name: submission.employee.fullName, subject: 'Please acknowledge your internship evaluation', message: 'Your supervisor completed your evaluation. Review it and acknowledge the agreed score or record a disagreement before countersigning.', link: '/intern/appraisals' }); }
  catch (error) { console.error('Unable to email intern evaluation copy:', error); }
  return NextResponse.json(appraisal, { status: 201 });
}
