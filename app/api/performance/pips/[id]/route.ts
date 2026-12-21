import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

function cleanDetails(value: unknown): Record<string, unknown> {
  let details: Record<string, unknown> = {};
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value || '{}') : value;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) details = parsed as Record<string, unknown>;
  } catch { throw new Error('Invalid PIP details.'); }
  return Object.fromEntries(Object.entries(details).filter(([key]) => !['success criteria', 'final outcome'].includes(key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_-]/g, ' ').trim())));
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const role = actor.role?.toLowerCase();
    const existing = await prisma.performanceImprovementPlan.findUnique({ where: { id: params.id } });
    if (!existing) return NextResponse.json({ error: 'PIP not found.' }, { status: 404 });
    const employee = await prisma.employee.findFirst({ where: { OR: [{ id: existing.employeeId }, { employeeNumber: existing.employeeId }] } });
    if (!employee) return NextResponse.json({ error: 'PIP applicant not found.' }, { status: 404 });
    const ownsRecord = [employee.id, employee.employeeNumber].includes(actor.employeeId || '');
    const isApplicant = ['employee', 'intern'].includes(role || '') && ownsRecord;
    if (['employee', 'intern'].includes(role || '') && !isApplicant) return NextResponse.json({ error: 'You can only update your own PIP.' }, { status: 403 });
    if (role === 'hod' && employee.dept !== actor.dept) return NextResponse.json({ error: 'This PIP is outside your department.' }, { status: 403 });
    if (!['employee', 'intern', 'hod', 'hr', 'admin'].includes(role || '')) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });

    const body = await request.json();
    const details = cleanDetails(body.detailsJson === undefined ? existing.detailsJson : body.detailsJson);
    let nextStatus = existing.status;
    if (body.submitToHod === true) {
      if (!isApplicant || !['RequestedFromApplicant', 'ReviewRequested'].includes(existing.status)) return NextResponse.json({ error: 'This PIP is not awaiting your response.' }, { status: 409 });
      const required = ['Identified Performance Gap', 'Related Workplan Activity', 'Related KPI/IPI', 'Expected Performance', 'Current Performance', 'Root Cause', 'Improvement Objectives', 'Corrective Actions', 'Support/Training Required', 'Responsible Officer', 'Review Date'];
      const missing = required.filter(key => !String(details[key] || '').trim());
      if (missing.length) return NextResponse.json({ error: `Complete these PIP fields before submitting: ${missing.join(', ')}.` }, { status: 400 });
      delete details['HOD Review Comment'];
      nextStatus = 'SubmittedToHOD';
    } else if (body.reviewAction) {
      if (role !== 'hod' || existing.status !== 'SubmittedToHOD') return NextResponse.json({ error: 'Only the HOD can review a submitted PIP.' }, { status: 403 });
      if (body.reviewAction === 'request-review') {
        const comment = String(body.reviewComment || '').trim();
        if (!comment) return NextResponse.json({ error: 'Enter the changes requested from the applicant.' }, { status: 400 });
        details['HOD Review Comment'] = comment;
        nextStatus = 'ReviewRequested';
      } else if (body.reviewAction === 'approve') {
        delete details['HOD Review Comment'];
        nextStatus = 'Active';
      } else return NextResponse.json({ error: 'Invalid PIP review action.' }, { status: 400 });
    }

    const pip = await prisma.performanceImprovementPlan.update({
      where: { id: params.id },
      data: {
        ...(body.status !== undefined && !isApplicant ? { status: body.status } : {}),
        ...(body.appraisalPeriod !== undefined ? { appraisalPeriod: body.appraisalPeriod } : {}),
        ...(body.startDate !== undefined ? { startDate: new Date(body.startDate) } : {}),
        ...(body.endDate !== undefined ? { endDate: new Date(body.endDate) } : {}),
        ...(body.duration !== undefined ? { duration: body.duration } : {}),
        ...(body.improvementAreas !== undefined ? { improvementAreas: JSON.stringify(Array.isArray(body.improvementAreas) ? body.improvementAreas : []) } : {}),
        ...(body.actionPlan !== undefined ? { actionPlan: body.actionPlan } : {}),
        ...(body.supervisor !== undefined && !isApplicant ? { supervisor: body.supervisor } : {}),
        ...(body.detailsJson !== undefined || body.submitToHod === true || body.reviewAction ? { detailsJson: JSON.stringify(details) } : {}),
        ...((body.submitToHod === true || body.reviewAction) ? { status: nextStatus } : {}),
        updatedAt: new Date(),
      }
    });

    if (body.submitToHod === true || body.reviewAction) {
      const applicant = await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber }, { email: employee.email }] }, select: { id: true } });
      const isReview = nextStatus === 'ReviewRequested';
      const message = body.submitToHod === true ? 'Your completed performance improvement plan has been submitted to your HOD.' : isReview ? `Your HOD requested changes to your performance improvement plan. ${String(body.reviewComment || '').trim()}` : 'Your HOD approved your performance improvement plan.';
      if (body.submitToHod === true) {
        const hodUsers = await prisma.user.findMany({ where: { role: { in: ['hod', 'HOD'] }, dept: employee.dept, isActive: true }, select: { id: true } });
        if (hodUsers.length) await prisma.notification.createMany({ data: hodUsers.map(hod => ({ userId: hod.id, title: 'PIP submitted for review', message: `${employee.fullName} submitted a performance improvement plan for your review.`, type: 'performance', link: '/hod/performance', referenceId: pip.id, referenceType: 'performance_improvement_plan' })) });
      }
      if (applicant) await prisma.notification.create({ data: { userId: applicant.id, title: isReview ? 'PIP review requested' : body.submitToHod ? 'PIP submitted to HOD' : 'PIP approved', message, type: 'performance', link: employee.isIntern ? '/intern/performance' : '/employee/performance', referenceId: pip.id, referenceType: 'performance_improvement_plan' } });
      await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: isReview ? 'Performance improvement plan review requested' : body.submitToHod ? 'Performance improvement plan submitted' : 'Performance improvement plan approved', message, link: employee.isIntern ? '/intern/performance' : '/employee/performance' });
    }
    return NextResponse.json({ ...pip, improvementAreas: pip.improvementAreas ? JSON.parse(pip.improvementAreas) : [] });
  } catch (error) {
    console.error('Error updating PIP:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to update PIP' }, { status: 500 });
  }
}
