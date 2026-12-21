import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const workPlan = await prisma.workPlan.update({
      where: { id },
      data: {
        objective: body.objective,
        target: body.target,
        progress: body.progress,
        status: body.status,
        dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
        linkedTargetId: body.linkedTargetId,
        tasks: body.tasks ? JSON.stringify(body.tasks) : undefined,
        keyResultArea: body.keyResultArea,
        specificActivities: body.specificActivities,
        expectedOutputs: body.expectedOutputs,
        expectedOutcomes: body.expectedOutcomes,
        performanceIndicators: body.performanceIndicators,
        annualTargets: body.annualTargets,
        weight: body.weight === undefined ? undefined : body.weight === null || body.weight === '' ? null : Number(body.weight),
        startDate: body.startDate === undefined ? undefined : body.startDate ? new Date(body.startDate) : null,
        supervisor: body.supervisor,
        requiredResources: body.requiredResources,
      }
    });
    
    return NextResponse.json(workPlan);
  } catch (error) {
    console.error('Error updating work plan:', error);
    return NextResponse.json({ error: 'Failed to update work plan' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    await prisma.workPlan.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting work plan:', error);
    return NextResponse.json({ error: 'Failed to delete work plan' }, { status: 500 });
  }
}
