import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, findSecretariatSupervisor, getPerformanceActor, isSupervisedByHos, performanceHome } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const employee = await findPerformanceEmployee(actor);
  const role = actor.role?.toLowerCase();
  const employeeId = request.nextUrl.searchParams.get('employeeId');
  if (role === 'hod') {
    const where: any = { employee: { dept: actor.dept } };
    if (employeeId) where.employeeId = employeeId;
    return NextResponse.json(await prisma.targetVariation.findMany({ where, include: { employee: { select: { id: true, fullName: true, employeeNumber: true, position: true, isIntern: true } } }, orderBy: { createdAt: 'desc' } }));
  }
  if (['hr', 'admin', 'hos'].includes(role || '')) return NextResponse.json(await prisma.targetVariation.findMany({ where: employeeId ? { employeeId } : {}, include: { employee: { select: { id: true, fullName: true, employeeNumber: true, position: true, dept: true, isIntern: true } } }, orderBy: { createdAt: 'desc' } }));
  if (!employee) return NextResponse.json([]);
  return NextResponse.json(await prisma.targetVariation.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: 'desc' } }));
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only staff may request a target variation.' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const year = String(body.financialYear || '');
  const proposedTarget = String(body.proposedTarget || '').trim();
  const justification = String(body.justification || '').trim();
  if (!/^\d{4}\/\d{4}$/.test(year) || !proposedTarget || !justification) return NextResponse.json({ error: 'Financial year, proposed target and justification are required.' }, { status: 400 });
  const approvedPlan = await prisma.performanceSubmission.findFirst({ where: { employeeId: employee.id, stage: 'planning', status: 'PlanningApproved' } });
  if (!approvedPlan) return NextResponse.json({ error: 'Target variation is available after the work plan has been approved.' }, { status: 409 });
  const variationId = String(body.id || '');
  const previous = variationId ? await prisma.targetVariation.findFirst({ where: { id: variationId, employeeId: employee.id, status: 'ReviewRequested' } }) : null;
  const variationStatus = isSupervisedByHos(actor.role) ? 'SubmittedToHOS' : 'SubmittedToHOD';
  const variation = previous
    ? await prisma.targetVariation.update({ where: { id: previous.id }, data: { financialYear: year, targetId: body.targetId || null, variationType: body.variationType === 'add' ? 'add' : 'amend', originalTarget: String(body.originalTarget || '').trim() || null, proposedTarget, justification, status: variationStatus, reviewComment: null, reviewedBy: null, reviewedAt: null } })
    : await prisma.targetVariation.create({ data: { employeeId: employee.id, financialYear: year, targetId: body.targetId || null, variationType: body.variationType === 'add' ? 'add' : 'amend', originalTarget: String(body.originalTarget || '').trim() || null, proposedTarget, justification, status: variationStatus } });
  const supervisor = isSupervisedByHos(actor.role) ? await findSecretariatSupervisor() : employee.supervisorId ? await prisma.user.findFirst({ where: { id: employee.supervisorId, role: { in: ['hod', 'HOD'] }, isActive: true }, select: { id: true } }) : await prisma.user.findFirst({ where: { role: { in: ['hod', 'HOD'] }, dept: employee.dept || '', isActive: true }, select: { id: true }, orderBy: { createdAt: 'asc' } });
  if (supervisor) await prisma.notification.create({ data: { userId: supervisor.id, title: 'Target variation request', message: `${employee.fullName} requested a target variation for ${year}.`, type: 'performance', link: isSupervisedByHos(actor.role) ? '/hos/performance?section=supervisor' : '/hod/performance?section=appraisals&view=Pending%20Appraisals', referenceId: variation.id, referenceType: 'target_variation' } });
  return NextResponse.json(variation, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const reviewerRole = actor.role?.toLowerCase();
  if (!['hod', 'hos'].includes(reviewerRole || '')) return NextResponse.json({ error: 'Only the supervising officer can review target variations.' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const variation = await prisma.targetVariation.findUnique({ where: { id: String(body.id || '') }, include: { employee: true } });
  if (!variation) return NextResponse.json({ error: 'Target variation not found.' }, { status: 404 });
  if (reviewerRole === 'hod' && variation.employee.dept !== actor.dept) return NextResponse.json({ error: 'Target variation not found in your department.' }, { status: 404 });
  if (reviewerRole === 'hod') {
    const subject = await prisma.user.findFirst({ where: { OR: [{ employeeId: variation.employee.employeeNumber }, { employeeId: variation.employee.id }, { email: variation.employee.email }] }, select: { role: true } });
    if (isSupervisedByHos(subject?.role)) return NextResponse.json({ error: 'HOD and HR target variations are reviewed by the Head of Secretariat.' }, { status: 403 });
  }
  if (reviewerRole === 'hos' && variation.status !== 'SubmittedToHOS' && variation.status !== 'ReviewRequested') return NextResponse.json({ error: 'This target variation is not awaiting Head of Secretariat review.' }, { status: 409 });
  if (reviewerRole === 'hod' && !['SubmittedToHOD', 'ReviewRequested'].includes(variation.status)) return NextResponse.json({ error: 'This target variation is not awaiting HOD review.' }, { status: 409 });
  const action = body.action === 'approve' ? 'approve' : body.action === 'request-review' ? 'request-review' : '';
  if (!action) return NextResponse.json({ error: 'Select approve or request review.' }, { status: 400 });
  if (action === 'request-review' && !String(body.comment || '').trim()) return NextResponse.json({ error: 'Enter review comments for the applicant.' }, { status: 400 });
  const updated = await prisma.targetVariation.update({ where: { id: variation.id }, data: { status: action === 'approve' ? 'Approved' : 'ReviewRequested', reviewComment: action === 'approve' ? null : String(body.comment).trim(), reviewedBy: actor.name, reviewedAt: new Date() } });
  const subject = await prisma.user.findFirst({ where: { OR: [{ employeeId: variation.employee.employeeNumber }, { email: variation.employee.email }] }, select: { role: true } });
  try { await sendApplicantWorkflowEmail({ employeeId: variation.employeeId, fallbackEmail: variation.employee.email, name: variation.employee.fullName, subject: action === 'approve' ? 'Target variation approved' : 'Target variation review requested', message: action === 'approve' ? `Your ${variation.financialYear} target variation was approved. The already-approved work plan and completed targets remain unchanged.` : `Your target variation needs review: ${String(body.comment).trim()}`, link: performanceHome(subject?.role, variation.employee.isIntern) }); } catch (error) { console.error('Target variation email failed:', error); }
  return NextResponse.json(updated);
}
