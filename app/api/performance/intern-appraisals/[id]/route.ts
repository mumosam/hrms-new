import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    if (!['hr', 'admin'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only HR can complete this section.' }, { status: 403 });
    const { id } = await params;
    const body = await request.json();
    const signature = typeof body.signature === 'string' ? body.signature : '';
    if (!signature.startsWith('data:image/')) return NextResponse.json({ error: 'Please provide the HR signature.' }, { status: 400 });
    const record = await prisma.internAppraisal.findUnique({ where: { id } });
    if (!record) return NextResponse.json({ error: 'Intern evaluation not found.' }, { status: 404 });
    const formData = JSON.parse(record.formData || '{}');
    const hrDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const updated = await prisma.internAppraisal.update({ where: { id }, data: { formData: JSON.stringify({ ...formData, hrName: actor.name, hrSignature: signature, hrDate }) } });
    await prisma.performanceSubmission.update({ where: { id: record.performanceSubmissionId }, data: { status: 'ApprovedByHR', reviewedBy: actor.name, reviewedAt: new Date(), approvedAt: new Date() } });
    const approvedPlan = await prisma.performanceSubmission.findFirst({ where: { employeeId: record.employeeId, stage: 'planning', status: 'PlanningApproved' }, orderBy: { updatedAt: 'desc' } });
    if (approvedPlan) await prisma.performanceSubmission.update({ where: { id: approvedPlan.id }, data: { status: 'Completed' } });
    try {
      const employee = await prisma.employee.findUnique({ where: { id: record.employeeId } });
      if (employee) await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: 'Intern appraisal approved by HR', message: 'Your internship evaluation has final HR approval. You can view and download the signed copy from Personal Appraisal Records.', link: '/intern/performance' });
    } catch (error) { console.error('Intern HR appraisal approval email failed:', error); }
    return NextResponse.json(updated);
  } catch (error) {
    console.error('HR intern evaluation sign-off failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not save HR sign-off.' }, { status: 500 });
  }
}
