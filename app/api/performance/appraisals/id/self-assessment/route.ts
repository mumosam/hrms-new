import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    const appraisal = await prisma.appraisal.update({
      where: { id },
      data: {
        selfAssessmentComments: body.selfAssessmentComments,
        status: body.status || 'Submitted',
        submittedDate: new Date(),
      }
    });
    
    return NextResponse.json(appraisal);
  } catch (error) {
    console.error('Error updating appraisal self-assessment:', error);
    return NextResponse.json({ error: 'Failed to update self-assessment' }, { status: 500 });
  }
}
