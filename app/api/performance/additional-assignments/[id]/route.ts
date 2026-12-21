import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';

type Context = { params: Promise<{ id: string }> | { id: string } };

async function findOwnedAssignment(request: NextRequest, id: string) {
  const actor = await getPerformanceActor(request);
  if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) {
    return { response: NextResponse.json({ error: 'Only staff can manage their assignments.' }, { status: 403 }) };
  }
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return { response: NextResponse.json({ error: 'Employee record not found.' }, { status: 404 }) };
  const assignment = await prisma.additionalAssignment.findUnique({ where: { id } });
  if (!assignment) return { response: NextResponse.json({ error: 'Additional assignment not found.' }, { status: 404 }) };
  if (assignment.employeeId !== employee.id) return { response: NextResponse.json({ error: 'You may only manage your own assignments.' }, { status: 403 }) };
  return { assignment, employee };
}

export async function PUT(request: NextRequest, { params }: Context) {
  try {
  const { id } = await params;
  const owned = await findOwnedAssignment(request, id);
  if ('response' in owned) return owned.response;
  const body = await request.json();
  const assignment = String(body.assignment || '').trim();
  const assignedBy = String(body.assignedBy || '').trim();
  const financialYear = String(body.financialYear || '').trim();
  if (!assignment || !assignedBy || !body.dateAssigned || !financialYear) return NextResponse.json({ error: 'Financial year, assignment, date assigned and assigned by are required.' }, { status: 400 });
  if (!['Not Started', 'In Progress', 'Completed'].includes(String(body.status || 'Not Started'))) return NextResponse.json({ error: 'Select a valid assignment status.' }, { status: 400 });
  if (body.completionDate && new Date(body.completionDate) < new Date(body.dateAssigned)) return NextResponse.json({ error: 'Completion date cannot be before the date assigned.' }, { status: 400 });
  try {
    const updated = await prisma.additionalAssignment.update({
      where: { id },
      data: {
        assignment,
        assignedBy,
        dateAssigned: new Date(body.dateAssigned),
        completionDate: body.completionDate ? new Date(body.completionDate) : null,
        status: String(body.status || 'Not Started'),
        financialYear,
        achievements: String(body.achievements || '').trim() || null,
        detailsJson: body.detailsJson === undefined ? undefined : (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)),
        startDate: new Date(body.dateAssigned),
        endDate: body.completionDate ? new Date(body.completionDate) : null,
      },
    });
    return NextResponse.json({ ...updated, dateAssigned: updated.dateAssigned || updated.startDate, completionDate: updated.completionDate || updated.endDate });
  } catch (error) {
    console.error('Failed to update additional assignment:', error);
    return NextResponse.json({ error: 'Failed to update the assignment.', details: error instanceof Error ? error.message : 'Unknown server error.' }, { status: 500 });
  }
  } catch (error) {
    console.error('Additional assignment update request failed:', error);
    return NextResponse.json({ error: 'The assignment update could not be processed.', details: error instanceof Error ? error.message : 'Unknown server error.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const { id } = await params;
  const owned = await findOwnedAssignment(request, id);
  if ('response' in owned) return owned.response;
  await prisma.additionalAssignment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
