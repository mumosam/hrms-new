import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor, isSupervisedByHos, performanceHome } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const requestedDept = searchParams.get('dept');
  if (['hod', 'hr'].includes(actor.role?.toLowerCase() || '') && searchParams.get('mine') === '1') {
    const employee = await findPerformanceEmployee(actor);
    if (!employee) return NextResponse.json([]);
    const ownRecords = await prisma.performanceSubmission.findMany({ where: { employeeId: employee.id }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json(ownRecords);
  }
  if (actor.role?.toLowerCase() === 'hod') {
    const dept = actor.dept;
    if (!dept) return NextResponse.json({ error: 'Your HOD account has no department assigned.' }, { status: 403 });
    if (requestedDept && requestedDept !== dept) return NextResponse.json({ error: 'Department access denied' }, { status: 403 });
    const records = await prisma.performanceSubmission.findMany({ where: { employee: { dept }, status: { in: ['SubmittedToHOD', 'ReviewRequested', 'PlanningApproved', 'ReportApproved', 'AppraisalSubmittedToHR', 'ApprovedByHR', 'ApprovedToHR', 'InternAppraisalSubmitted'] } }, include: { employee: { select: { id: true, employeeNumber: true, fullName: true, dept: true, position: true, isIntern: true, email: true } }, internAppraisal: true }, orderBy: { submittedAt: 'desc' } });
    const staff = await prisma.employee.findMany({ where: { dept, isActive: true }, select: { id: true, employeeNumber: true, fullName: true, dept: true, position: true, isIntern: true, email: true } });
    const plans = await prisma.workPlan.findMany({ where: { employeeId: { in: staff.flatMap(person => [person.id, person.employeeNumber]) } }, select: { employeeId: true, updatedAt: true } });
    const seen = new Set(records.map(record => record.employeeId));
    const visible = staff.filter(person => !seen.has(person.id) && plans.some(plan => plan.employeeId === person.id || plan.employeeId === person.employeeNumber)).map(person => ({ id: `visible-${person.id}`, employeeId: person.id, stage: 'planning', status: 'VisibleToSupervisor', submittedAt: plans.find(plan => plan.employeeId === person.id || plan.employeeId === person.employeeNumber)?.updatedAt || new Date(), employee: person, internAppraisal: null }));
    return NextResponse.json([...visible, ...records]);
  }
  if (actor.role?.toLowerCase() === 'hos' && searchParams.get('kind') === 'supervised') {
    const leaders = await prisma.user.findMany({ where: { role: { in: ['hod', 'HOD', 'hr', 'HR'] }, isActive: true }, select: { employeeId: true, email: true } });
    const identifiers = leaders.map(leader => leader.employeeId).filter((value): value is string => Boolean(value));
    const emails = leaders.map(leader => leader.email).filter(Boolean);
    const employees = await prisma.employee.findMany({ where: { OR: [{ id: { in: identifiers } }, { employeeNumber: { in: identifiers } }, { email: { in: emails } }] }, select: { id: true } });
    const leaderIds = employees.map(employee => employee.id);
    const records = await prisma.performanceSubmission.findMany({ where: { employeeId: { in: leaderIds }, status: { in: ['SubmittedToHOS', 'ReviewRequested'] } }, include: { employee: { select: { id: true, employeeNumber: true, fullName: true, dept: true, position: true, isIntern: true, email: true } } }, orderBy: { submittedAt: 'desc' } });
    const leaderEmployees = await prisma.employee.findMany({ where: { id: { in: leaderIds } }, select: { id: true, employeeNumber: true, fullName: true, dept: true, position: true, isIntern: true, email: true } });
    const plans = await prisma.workPlan.findMany({ where: { employeeId: { in: leaderEmployees.flatMap(person => [person.id, person.employeeNumber]) } }, select: { employeeId: true, updatedAt: true } });
    const seen = new Set(records.map(record => record.employeeId));
    const visible = leaderEmployees.filter(person => !seen.has(person.id) && plans.some(plan => plan.employeeId === person.id || plan.employeeId === person.employeeNumber)).map(person => ({ id: `visible-${person.id}`, employeeId: person.id, stage: 'planning', status: 'VisibleToSupervisor', submittedAt: plans.find(plan => plan.employeeId === person.id || plan.employeeId === person.employeeNumber)?.updatedAt || new Date(), employee: person }));
    return NextResponse.json([...visible, ...records]);
  }
  if (['hr', 'admin', 'hos'].includes(actor.role?.toLowerCase() || '')) {
    const kind = searchParams.get('kind');
    const statuses = kind === 'hod' ? ['SubmittedToHOS', 'SubmittedToHR'] : kind === 'appraisal' ? ['AppraisalSubmittedToHR', 'InternAppraisalSubmitted'] : kind === 'planning' ? ['PlanningApproved'] : ['ApprovedToHR', 'InternAppraisalSubmitted'];
    const requestedEmployeeId = searchParams.get('employeeId');
    const employee = requestedEmployeeId ? await prisma.employee.findFirst({ where: { OR: [{ id: requestedEmployeeId }, { employeeNumber: requestedEmployeeId }] }, select: { id: true } }) : null;
    if (requestedEmployeeId && !employee) return NextResponse.json([]);
    const records = await prisma.performanceSubmission.findMany({ where: { status: { in: statuses }, ...(employee ? { employeeId: employee.id } : {}) }, include: { employee: { select: { id: true, employeeNumber: true, fullName: true, dept: true, position: true, isIntern: true, email: true } }, internAppraisal: true }, orderBy: { submittedAt: 'desc' } });
    return NextResponse.json(records);
  }
  if (requestedDept) return NextResponse.json({ error: 'Only an HOD can view department submissions.' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json([]);
  const records = await prisma.performanceSubmission.findMany({ where: { employeeId: employee.id }, include: { internAppraisal: true }, orderBy: { updatedAt: 'desc' } });
  return NextResponse.json(records);
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const role = actor.role?.toLowerCase();
  if (!['employee', 'intern', 'hod', 'hr'].includes(role || '')) return NextResponse.json({ error: 'Only staff can submit their own performance.' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json({ error: 'Employee record not found' }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const supervisedByHos = isSupervisedByHos(role);
  const supervisorName = supervisedByHos ? 'Head of Secretariat' : 'HOD';
  const stage = body.stage === 'planning' ? 'planning' : 'report';
  if (stage === 'planning') {
    const workPlanCount = await prisma.workPlan.count({ where: { employeeId: { in: [employee.id, employee.employeeNumber] } } });
    if (!workPlanCount) return NextResponse.json({ error: 'Add at least one individual target before submitting your performance plan.' }, { status: 409 });
  }
  if (stage === 'report') {
    const approvedPlan = await prisma.performanceSubmission.findFirst({ where: { employeeId: employee.id, stage: 'planning', status: 'PlanningApproved' }, orderBy: { updatedAt: 'desc' } });
    if (!approvedPlan) return NextResponse.json({ error: `Your ${supervisorName} must approve your performance plan before you submit a performance report.` }, { status: 409 });
    const [plans, targets] = await Promise.all([
      prisma.workPlan.findMany({ where: { employeeId: { in: [employee.id, employee.employeeNumber] } }, select: { reportJson: true } }),
      prisma.quarterlyTarget.findMany({ where: { employeeId: { in: [employee.id, employee.employeeNumber] } }, select: { detailsJson: true } }),
    ]);
    const hasWorkplanReport = plans.some(plan => {
      try {
        const data = JSON.parse(plan.reportJson || '{}');
        const hasEvidence = Boolean(String(data.supportingEvidence || '').trim() || data.supportingDocument?.dataUrl || data.supportingDocuments?.some((file: any) => file?.dataUrl));
        return Boolean(String(data.completedActivities || '').trim() && String(data.actualAchievements || '').trim() && String(data.challenges || '').trim() && String(data.correctiveActions || '').trim() && hasEvidence);
      } catch { return false; }
    });
    const hasTargetReport = targets.some(target => {
      try {
        const data = JSON.parse(target.detailsJson || '{}');
        const hasEvidence = Boolean(String(data.supportingEvidence || '').trim() || data.supportingDocument?.dataUrl || data.supportingDocuments?.some((file: any) => file?.dataUrl));
        return Boolean(String(data.actualAchievement || '').trim() && String(data.achievementPercentage ?? '').trim() && String(data.challenges || '').trim() && String(data.correctiveActions || '').trim() && String(data.appraiseeComments || '').trim() && hasEvidence);
      } catch { return false; }
    });
    if (!hasWorkplanReport && !hasTargetReport) return NextResponse.json({ error: 'Complete and save the required workplan or quarterly report fields, including actual achievements, challenges, corrective actions and supporting evidence, before submitting.' }, { status: 409 });
  }
  const destination = supervisedByHos ? 'SubmittedToHOS' : 'SubmittedToHOD';
  const home = performanceHome(role, employee.isIntern);
  const existing = await prisma.performanceSubmission.findFirst({ where: { employeeId: employee.id, stage, status: { in: ['SubmittedToHOD', 'ReviewRequested', 'SubmittedToHR', 'SubmittedToHOS'] } }, orderBy: { createdAt: 'desc' } });
  if (['SubmittedToHOD', 'SubmittedToHR', 'SubmittedToHOS'].includes(existing?.status || '')) return NextResponse.json({ error: 'Your performance is already in the review workflow.', submission: existing }, { status: 409 });
  const reviewMessage = `Your ${stage === 'planning' ? 'performance plan' : 'performance report'} has been resubmitted to your ${supervisorName} for review.`;
  const receivedMessage = `Your ${stage === 'planning' ? 'performance plan' : 'performance report'} was sent to your ${supervisorName} for review.`;
  if (existing?.status === 'ReviewRequested') {
    const updated = await prisma.performanceSubmission.update({ where: { id: existing.id }, data: { status: destination, submittedAt: new Date(), reviewComment: null, reviewedBy: null, reviewedAt: null } });
    await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: 'Performance submission resubmitted', message: reviewMessage, link: home });
    return NextResponse.json(updated);
  }
  const submission = await prisma.performanceSubmission.create({ data: { employeeId: employee.id, submittedBy: actor.name, stage, status: destination } });
  await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: 'Performance submission received', message: receivedMessage, link: home });
  if (supervisedByHos) {
    try {
      const secretariat = await prisma.user.findMany({ where: { role: { in: ['hos', 'HOS'] }, isActive: true }, select: { id: true } });
      if (secretariat.length) await prisma.notification.createMany({ data: secretariat.map(user => ({ userId: user.id, title: `${role === 'hr' ? 'HR' : 'HOD'} performance submitted`, message: `${employee.fullName} submitted a ${stage === 'planning' ? 'performance plan' : 'performance report'} for your review.`, type: 'performance', link: '/hos/performance?section=supervisor', referenceId: submission.id, referenceType: 'performance_submission' })) });
    } catch (error) { console.error('Unable to notify the Head of Secretariat:', error); }
  }
  return NextResponse.json(submission, { status: 201 });
}
