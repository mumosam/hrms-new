// app/api/performance/kpis/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET - Fetch a single KPI by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    
    console.log(`📡 Fetching KPI: ${id}`);
    
    // Remove the include since relations are not defined
    const kpi = await prisma.kPI.findUnique({
      where: { id }
    });
    
    if (!kpi) {
      return NextResponse.json(
        { error: 'KPI not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(kpi);
  } catch (error) {
    console.error('Error fetching KPI:', error);
    return NextResponse.json(
      { error: 'Failed to fetch KPI' },
      { status: 500 }
    );
  }
}

// PUT - Update a KPI
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    console.log(`📝 Updating KPI: ${id}`, body);

    // Check if KPI exists
    const existing = await prisma.kPI.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'KPI not found' },
        { status: 404 }
      );
    }

    // Update only the fields that exist in the schema
    const updateData: any = {
      updatedAt: new Date(),
    };

    const allowedFields = [
      'title', 'description', 'targetValue', 'currentValue',
      'measurementMethod', 'frequency', 'performanceScore', 
      'progress', 'targetDeadline', 'linkedWorkPlanId', 
      'linkedGoalId', 'employeeId', 'detailsJson'
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === 'detailsJson' && body[field] && typeof body[field] !== 'string') {
          updateData[field] = JSON.stringify(body[field]);
        } else if (field === 'targetDeadline') {
          updateData[field] = body[field] ? new Date(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const kpi = await prisma.kPI.update({
      where: { id },
      data: updateData,
    });

    console.log(`✅ KPI updated: ${id}`);

    return NextResponse.json(kpi);
  } catch (error) {
    console.error('Error updating KPI:', error);
    return NextResponse.json(
      { error: 'Failed to update KPI', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a KPI
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;

    console.log(`🗑️ Deleting KPI: ${id}`);

    // Check if KPI exists
    const existing = await prisma.kPI.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'KPI not found' },
        { status: 404 }
      );
    }

    await prisma.kPI.delete({ where: { id } });

    console.log(`✅ KPI deleted: ${id}`);

    return NextResponse.json({ 
      success: true,
      message: 'KPI deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting KPI:', error);
    return NextResponse.json(
      { error: 'Failed to delete KPI', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
