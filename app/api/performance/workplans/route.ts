import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { findPerformanceEmployee, findSecretariatSupervisor, getPerformanceActor, isSupervisedByHos, notifyPerformanceSupervisor } from '@/lib/performanceAuth';
import { linkedObjectiveIsAllowed } from '@/lib/departmentObjectives';

export async function GET(request: NextRequest) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const role = actor.role?.toLowerCase();
    let where: any = {};
    if (['employee', 'intern'].includes(role || '')) {
      const own = await findPerformanceEmployee(actor);
      if (!own) return NextResponse.json([]);
      if (employeeId && ![own.id, own.employeeNumber].includes(employeeId)) return NextResponse.json({ error: 'You may only view your own workplans.' }, { status: 403 });
      where.employeeId = { in: [own.id, own.employeeNumber] };
    } else if (role === 'hod') {
      if (employeeId) {
        const employee = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] }, select: { id: true, employeeNumber: true, dept: true } });
        if (!employee || employee.dept !== actor.dept) return NextResponse.json({ error: 'Staff member is outside your department.' }, { status: 403 });
        where.employeeId = { in: [employee.id, employee.employeeNumber] };
      } else if (searchParams.get('dept') && searchParams.get('dept') !== actor.dept) return NextResponse.json({ error: 'Department access denied.' }, { status: 403 });
      else if (searchParams.get('dept')) {
        if (!actor.dept) return NextResponse.json({ error: 'Your HOD account has no department assigned.' }, { status: 403 });
        const department = actor.dept;
        const employees = await prisma.employee.findMany({ where: { dept: department }, select: { id: true, employeeNumber: true } });
        where.employeeId = { in: employees.flatMap(employee => [employee.id, employee.employeeNumber]) };
      } else {
        const own = await findPerformanceEmployee(actor);
        where.employeeId = { in: own ? [own.id, own.employeeNumber] : [] };
      }
    } else if (['hr', 'admin', 'hos'].includes(role || '') && employeeId) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] }, select: { id: true, employeeNumber: true } });
      where.employeeId = employee ? { in: [employee.id, employee.employeeNumber] } : employeeId;
    } else if (!['hr', 'admin', 'hos'].includes(role || '')) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    
    const workPlans = await prisma.workPlan.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    
    return NextResponse.json(workPlans);
  } catch (error) {
    console.error('Error fetching work plans:', error);
    return NextResponse.json({ error: 'Failed to fetch work plans' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body.dueDate) return NextResponse.json({ error: 'A due date is required for a workplan.' }, { status: 400 });
    const actor = await getPerformanceActor(request);
    if (!actor || !['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Not allowed to create a workplan.' }, { status: 403 });
    const own = await findPerformanceEmployee(actor);
    const employee = await prisma.employee.findFirst({
      where: { OR: [{ id: body.employeeId }, { employeeNumber: body.employeeId }] },
      select: { id: true, dept: true, supervisorId: true },
    });
    if (!own || !employee || employee.id !== own.id) return NextResponse.json({ error: 'You may only create workplans for your own profile.' }, { status: 403 });
    let supervisorName = '';
    if (isSupervisedByHos(actor.role)) {
      const secretariat = await findSecretariatSupervisor();
      if (!secretariat?.name) return NextResponse.json({ error: 'No active Head of Secretariat is assigned. Contact the administrator before adding a target.' }, { status: 409 });
      supervisorName = secretariat.name;
    } else {
      const hodRoles = { in: ['hod', 'HOD'] };
      const assignedHod = employee?.supervisorId
        ? await prisma.user.findFirst({ where: { id: employee.supervisorId, role: hodRoles, dept: employee.dept }, select: { name: true } })
        : null;
      const departmentHod = assignedHod || await prisma.user.findFirst({ where: { role: hodRoles, dept: employee?.dept || '', isActive: true }, select: { name: true }, orderBy: { createdAt: 'asc' } });
      if (!departmentHod?.name) return NextResponse.json({ error: 'No active HOD is assigned to your department. Contact HR before adding a workplan.' }, { status: 409 });
      supervisorName = departmentHod.name;
    }
    const linkedTargetId = String(body.linkedTargetId || '');
    if (!linkedTargetId || !(await linkedObjectiveIsAllowed(actor.role?.toLowerCase() || '', employee.dept, linkedTargetId, body.financialYear || undefined))) {
      return NextResponse.json({ error: ['employee', 'intern'].includes(actor.role?.toLowerCase() || '') ? 'Select a department objective from your HOD PAS targets.' : 'Select a departmental objective set by the Head of Secretariat.' }, { status: 400 });
    }
    const requestedStatus = String(body.status || 'Not Started');
    const allowedStatuses = new Set(['Not Started', 'In Progress', 'Completed']);
    if (!allowedStatuses.has(requestedStatus)) return NextResponse.json({ error: 'Invalid work plan status.' }, { status: 400 });
    
    const workPlan = await prisma.workPlan.create({
      data: {
        employeeId: employee?.id || body.employeeId,
        title: body.title || body.objective,
        objective: body.objective,
        target: body.target,
        dueDate: new Date(body.dueDate),
        linkedTargetId,
        keyResultArea: body.keyResultArea || null,
        specificActivities: body.specificActivities || null,
        expectedOutputs: body.expectedOutputs || null,
        expectedOutcomes: body.expectedOutcomes || null,
        performanceIndicators: body.performanceIndicators || null,
        annualTargets: body.annualTargets || null,
        weight: body.weight === undefined || body.weight === null || body.weight === '' ? null : Number(body.weight),
        startDate: body.startDate ? new Date(body.startDate) : null,
        supervisor: supervisorName,
        requiredResources: body.requiredResources || null,
        financialYear: body.financialYear || null,
        detailsJson: body.detailsJson ? (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)) : null,
        reportJson: body.reportJson ? (typeof body.reportJson === 'string' ? body.reportJson : JSON.stringify(body.reportJson)) : null,
        progress: 0,
        status: requestedStatus,
        quarter: new Date().toLocaleDateString(),
        year: new Date().getFullYear(),
        tasks: Array.isArray(body.tasks) ? JSON.stringify(body.tasks) : typeof body.tasks === 'string' ? body.tasks : '[]',
      }
    });
    
    const owner = await prisma.employee.findFirst({ where: { OR: [{ id: workPlan.employeeId }, { employeeNumber: workPlan.employeeId }] }, select: { id: true, fullName: true, dept: true, supervisorId: true } });
    if (owner) await notifyPerformanceSupervisor(owner, actor.role, 'An individual target was saved.', workPlan.id);
    return NextResponse.json(workPlan, { status: 201 });
  } catch (error) {
    console.error('Error creating work plan:', error);
    return NextResponse.json({ error: 'Failed to create work plan' }, { status: 500 });
  }
}
