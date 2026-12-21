import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor, notifyPerformanceSupervisor } from '@/lib/performanceAuth';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (body.reportUpdate) {
      const actor = await getPerformanceActor(request);
      if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only the staff member can submit this report.' }, { status: 403 });
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
      const target = await prisma.quarterlyTarget.findUnique({ where: { id } });
      if (!employee || !target || ![employee.id, employee.employeeNumber].includes(target.employeeId)) return NextResponse.json({ error: 'Quarterly target not found in your profile.' }, { status: 404 });
    }

    const target = await prisma.quarterlyTarget.update({
      where: { id },
      data: {
        title: body.title,
        quarter: body.quarter,
        year: body.year,
        target: body.target ?? body.kpiMeasurement,
        kpiMeasurement: body.kpiMeasurement,
        expectedOutcome: body.expectedOutcome,
        completionTimeline: body.completionTimeline,
        weight: 0,
        progress: body.progress,
        status: body.status,
        supervisorComments: body.supervisorComments,
        score: body.score,
        linkedWorkPlanId: body.linkedWorkPlanId,
        detailsJson: body.detailsJson === undefined ? undefined : (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)),
        updatedAt: new Date(),
      },
    });

    const actor = await getPerformanceActor(request);
    const owner = await prisma.employee.findFirst({ where: { OR: [{ id: target.employeeId }, { employeeNumber: target.employeeId }] }, select: { id: true, fullName: true, dept: true, supervisorId: true } });
    if (owner && actor) await notifyPerformanceSupervisor(owner, actor.role, `A ${target.quarter} quarterly result was updated.`, target.id);
    return NextResponse.json(target);
  } catch (error) {
    console.error('Error updating quarterly target:', error);
    return NextResponse.json({ error: 'Failed to update quarterly target' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    await prisma.quarterlyTarget.delete({ where: { id } });
    return NextResponse.json({ message: 'Quarterly target deleted successfully' });
  } catch (error) {
    console.error('Error deleting quarterly target:', error);
    return NextResponse.json({ error: 'Failed to delete quarterly target' }, { status: 500 });
  }
}

