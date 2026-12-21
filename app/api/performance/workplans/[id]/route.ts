// app/api/performance/workplans/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor, notifyPerformanceSupervisor } from '@/lib/performanceAuth';
import { linkedObjectiveIsAllowed } from '@/lib/departmentObjectives';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    // Await params if it's a Promise (Next.js 15+)
    const { id } = await params;
    const body = await request.json();

    console.log('📝 Updating work plan:', id, body);

    // Check if work plan exists
    const existing = await prisma.workPlan.findUnique({
      where: { id: id }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Work plan not found' },
        { status: 404 }
      );
    }

    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const role = actor.role?.toLowerCase();
    if (['employee', 'intern', 'hr'].includes(role || '')) {
      const own = await findPerformanceEmployee(actor);
      if (!own || ![own.id, own.employeeNumber].includes(existing.employeeId)) return NextResponse.json({ error: 'You may only update your own target.' }, { status: 403 });
    } else if (role === 'hod') {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: existing.employeeId }, { employeeNumber: existing.employeeId }] }, select: { dept: true } });
      if (!employee || employee.dept !== actor.dept) return NextResponse.json({ error: 'Target is outside your department.' }, { status: 403 });
    } else if (!['hr', 'admin'].includes(role || '')) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });

    if (body.reportUpdate) {
      const actor = await getPerformanceActor(request);
      if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only the staff member can submit this report.' }, { status: 403 });
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
      if (!employee || ![employee.id, employee.employeeNumber].includes(existing.employeeId)) return NextResponse.json({ error: 'Workplan not found in your profile.' }, { status: 404 });
    }

    // Build update data - only include fields that are provided
    const updateData: any = {
      updatedAt: new Date(),
    };

    // Only include fields that are provided and not undefined
    if (body.objective !== undefined && body.objective !== null) updateData.objective = body.objective;
    if (body.target !== undefined && body.target !== null) updateData.target = body.target;
    if (body.dueDate !== undefined && body.dueDate !== null) {
      updateData.dueDate = new Date(body.dueDate);
    }
    if (body.progress !== undefined && body.progress !== null) updateData.progress = body.progress;
    if (body.status !== undefined && body.status !== null) updateData.status = body.status;
    if (body.quarter !== undefined && body.quarter !== null) updateData.quarter = body.quarter;
    if (body.year !== undefined && body.year !== null) updateData.year = body.year;
    if (body.linkedTargetId !== undefined) {
      const linkedTargetId = String(body.linkedTargetId || '');
      const owner = await prisma.employee.findFirst({ where: { OR: [{ id: existing.employeeId }, { employeeNumber: existing.employeeId }] }, select: { dept: true, employeeNumber: true, email: true } });
      const ownerUser = owner ? await prisma.user.findFirst({ where: { OR: [{ employeeId: owner.employeeNumber }, ...(owner.email ? [{ email: owner.email }] : [])] }, select: { role: true } }) : null;
      const ownerRole = ownerUser?.role?.toLowerCase() || role || '';
      if (!linkedTargetId || !(await linkedObjectiveIsAllowed(ownerRole, owner?.dept, linkedTargetId, body.financialYear || existing.financialYear || undefined))) {
        return NextResponse.json({ error: ['employee', 'intern'].includes(ownerRole) ? 'Select a department objective from your HOD PAS targets.' : 'Select a departmental objective set by the Head of Secretariat.' }, { status: 400 });
      }
      updateData.linkedTargetId = linkedTargetId;
    }
    if (body.title !== undefined && body.title !== null) updateData.title = body.title;
    for (const field of ['keyResultArea', 'specificActivities', 'expectedOutputs', 'expectedOutcomes', 'performanceIndicators', 'annualTargets', 'supervisor', 'requiredResources', 'financialYear'] as const) {
      if (body[field] !== undefined) updateData[field] = body[field] || null;
    }
    if (body.detailsJson !== undefined) updateData.detailsJson = typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson || {});
    if (body.weight !== undefined) updateData.weight = body.weight === null || body.weight === '' ? null : Number(body.weight);
    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.reportJson !== undefined) updateData.reportJson = typeof body.reportJson === 'string' ? body.reportJson : JSON.stringify(body.reportJson || {});

    // 🔥 FIX: Handle tasks properly - always ensure it's a JSON string
    if (body.tasks !== undefined) {
      // If tasks is an array, stringify it
      if (Array.isArray(body.tasks)) {
        updateData.tasks = JSON.stringify(body.tasks);
      } 
      // If tasks is a string, use it directly
      else if (typeof body.tasks === 'string') {
        updateData.tasks = body.tasks;
      } 
      // If tasks is null or undefined, set to empty array
      else {
        updateData.tasks = '[]';
      }
    }

    // 🔥 If tasks is not provided but we're updating progress, keep existing tasks
    if (body.tasks === undefined && body.progress !== undefined) {
      // Keep existing tasks as is
      updateData.tasks = existing.tasks;
    }

    console.log('📝 Update data:', updateData);

    const workPlan = await prisma.workPlan.update({
      where: { id: id },
      data: updateData
    });

    console.log('✅ Work plan updated:', workPlan.id);

    // Parse tasks back to array for response
    const responseData = {
      ...workPlan,
      tasks: workPlan.tasks ? JSON.parse(workPlan.tasks) : []
    };

    const owner = await prisma.employee.findFirst({ where: { OR: [{ id: workPlan.employeeId }, { employeeNumber: workPlan.employeeId }] }, select: { id: true, fullName: true, dept: true, supervisorId: true } });
    const own = await findPerformanceEmployee(actor);
    if (owner && own && [own.id, own.employeeNumber].includes(workPlan.employeeId)) await notifyPerformanceSupervisor(owner, actor.role, 'An individual target was updated.', workPlan.id);
    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Error updating work plan:', error);
    return NextResponse.json(
      { error: 'Failed to update work plan', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    
    const workPlan = await prisma.workPlan.findUnique({
      where: { id: id },
    });

    if (!workPlan) {
      return NextResponse.json(
        { error: 'Work plan not found' },
        { status: 404 }
      );
    }

    // Parse tasks back to array for response
    const responseData = {
      ...workPlan,
      tasks: workPlan.tasks ? JSON.parse(workPlan.tasks) : []
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('Error fetching work plan:', error);
    return NextResponse.json(
      { error: 'Failed to fetch work plan' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    
    // Check if work plan exists
    const existing = await prisma.workPlan.findUnique({
      where: { id: id }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Work plan not found' },
        { status: 404 }
      );
    }

    const actor = await getPerformanceActor(request);
    if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only the staff member can delete their own target.' }, { status: 403 });
    const own = await findPerformanceEmployee(actor);
    if (!own || ![own.id, own.employeeNumber].includes(existing.employeeId)) return NextResponse.json({ error: 'You may only delete your own target.' }, { status: 403 });
    await prisma.workPlan.delete({
      where: { id: id },
    });

    console.log('✅ Work plan deleted:', id);

    return NextResponse.json({ 
      success: true,
      message: 'Work plan deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting work plan:', error);
    return NextResponse.json(
      { error: 'Failed to delete work plan' },
      { status: 500 }
    );
  }
}
