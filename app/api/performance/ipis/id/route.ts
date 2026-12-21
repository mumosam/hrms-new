import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const ipi = await prisma.individualPerformanceIndicator.update({
      where: { id },
      data: {
        indicatorName: body.indicatorName,
        target: body.target,
        current: body.current,
        progress: body.progress,
        measurementCriteria: body.measurementCriteria,
        expectedPerformance: body.expectedPerformance,
      }
    });
    
    return NextResponse.json(ipi);
  } catch (error) {
    console.error('Error updating IPI:', error);
    return NextResponse.json({ error: 'Failed to update IPI' }, { status: 500 });
  }
}
