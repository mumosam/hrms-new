import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json([]);
  const rows = await prisma.additionalAssignment.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json(rows.map(row => ({ ...row, dateAssigned: row.dateAssigned || row.startDate, completionDate: row.completionDate || row.endDate })));
}

export async function POST(request: NextRequest) {
  try {
  const actor = await getPerformanceActor(request);
  if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only staff can add their additional assignments.' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
  const body = await request.json();
  if (!String(body.assignment || '').trim() || !String(body.assignedBy || '').trim() || !body.dateAssigned || !String(body.financialYear || '').trim()) return NextResponse.json({ error: 'Financial year, assignment, date assigned and assigned by are required.' }, { status: 400 });
  if (!['Not Started', 'In Progress', 'Completed'].includes(String(body.status || 'Not Started'))) return NextResponse.json({ error: 'Select a valid assignment status.' }, { status: 400 });
  if (body.completionDate && new Date(body.completionDate) < new Date(body.dateAssigned)) return NextResponse.json({ error: 'Completion date cannot be before the date assigned.' }, { status: 400 });
  try {
    const row = await prisma.additionalAssignment.create({ data: {
      employeeId: employee.id,
      financialYear: String(body.financialYear),
      assignment: String(body.assignment).trim(),
      assignedBy: String(body.assignedBy).trim(),
      dateAssigned: new Date(body.dateAssigned),
      completionDate: body.completionDate ? new Date(body.completionDate) : null,
      status: String(body.status || 'Not Started'),
      achievements: String(body.achievements || '').trim() || null,
      detailsJson: body.detailsJson ? (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)) : null,
      startDate: new Date(body.dateAssigned),
      endDate: body.completionDate ? new Date(body.completionDate) : null,
    } });
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    console.error('Failed to create additional assignment:', error);
    return NextResponse.json({ error: 'Failed to save the assignment.', details: error instanceof Error ? error.message : 'Unknown server error.' }, { status: 500 });
  }
  } catch (error) {
    console.error('Additional assignment request failed:', error);
    return NextResponse.json({ error: 'The assignment request could not be processed.', details: error instanceof Error ? error.message : 'Unknown server error.' }, { status: 500 });
  }
}
