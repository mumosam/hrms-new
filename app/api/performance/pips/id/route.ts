import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const pip = await prisma.performanceImprovementPlan.update({
      where: { id },
      data: {
        status: body.status,
        improvementAreas: body.improvementAreas ? JSON.stringify(body.improvementAreas) : undefined,
        actionPlan: body.actionPlan,
        successMetrics: body.successMetrics,
      }
    });
    
    return NextResponse.json(pip);
  } catch (error) {
    console.error('Error updating PIP:', error);
    return NextResponse.json({ error: 'Failed to update PIP' }, { status: 500 });
  }
}
