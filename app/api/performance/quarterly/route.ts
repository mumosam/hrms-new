import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor, notifyPerformanceSupervisor } from '@/lib/performanceAuth';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    
    const employee = employeeId ? await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] }, select: { id: true, employeeNumber: true } }) : null;
    const targets = await prisma.quarterlyTarget.findMany({
      where: employeeId ? { employeeId: employee ? { in: [employee.id, employee.employeeNumber] } : employeeId } : {},
      orderBy: [{ year: 'desc' }, { quarter: 'asc' }]
    });
    
    return NextResponse.json(targets);
  } catch (error) {
    console.error('Error fetching quarterly targets:', error);
    return NextResponse.json({ error: 'Failed to fetch quarterly targets' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const target = await prisma.quarterlyTarget.create({
      data: {
        employeeId: body.employeeId,
        title: body.title,
        quarter: body.quarter,
        year: body.year,
        target: body.target,
        kpiMeasurement: body.kpiMeasurement,
        expectedOutcome: body.expectedOutcome,
        completionTimeline: body.completionTimeline,
        weight: 0,
        progress: body.progress || 0,
        status: body.status || 'Not Started',
        linkedWorkPlanId: body.linkedWorkPlanId,
        linkedDeptTargetId: body.linkedDeptTargetId,
        supervisorComments: body.supervisorComments,
        detailsJson: body.detailsJson ? (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)) : null
      }
    });
    
    const actor = await getPerformanceActor(request);
    const owner = await prisma.employee.findFirst({ where: { OR: [{ id: target.employeeId }, { employeeNumber: target.employeeId }] }, select: { id: true, fullName: true, dept: true, supervisorId: true } });
    if (owner) await notifyPerformanceSupervisor(owner, actor?.role, `A ${target.quarter} quarterly result was saved.`, target.id);
    return NextResponse.json(target, { status: 201 });
  } catch (error) {
    console.error('Error creating quarterly target:', error);
    return NextResponse.json({ error: 'Failed to create quarterly target' }, { status: 500 });
  }
}
