import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, findSecretariatSupervisor, getPerformanceActor, isSupervisedByHos } from '@/lib/performanceAuth';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const role = actor.role?.toLowerCase();
  const requestedId = new URL(request.url).searchParams.get('employeeId');
  const ownEmployee = await findPerformanceEmployee(actor);
  let employee = ownEmployee;
  if (requestedId && requestedId !== ownEmployee?.id && requestedId !== ownEmployee?.employeeNumber) {
    if (!['hod', 'hr', 'admin', 'hos'].includes(role || '')) return NextResponse.json({ error: 'You may only view your own performance.' }, { status: 403 });
    employee = await prisma.employee.findFirst({ where: { OR: [{ id: requestedId }, { employeeNumber: requestedId }] } });
    if (!employee || (role === 'hod' && employee.dept !== actor.dept)) return NextResponse.json({ error: 'Staff member not found in your department.' }, { status: 404 });
  }
  if (!employee) return NextResponse.json({ error: 'Employee record not found' }, { status: 404 });
  const subjectUser = await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber }, { employeeId: employee.id }, { email: employee.email }] }, select: { role: true } });
  const departmentHead = isSupervisedByHos(subjectUser?.role)
    ? await findSecretariatSupervisor()
    : role === 'hod' && actor.dept === employee.dept && employee.id !== ownEmployee?.id
    ? actor
    : (employee.supervisorId ? await prisma.user.findFirst({ where: { id: employee.supervisorId, role: { in: ['hod', 'HOD'] }, dept: employee.dept }, select: { id: true, name: true } }) : null)
      || await prisma.user.findFirst({ where: { role: { in: ['hod', 'HOD'] }, dept: employee.dept, isActive: true }, select: { id: true, name: true }, orderBy: { createdAt: 'asc' } });
  if (new URL(request.url).searchParams.get('metadata') === '1') {
    return NextResponse.json({ employee: { id: employee.id, employeeNumber: employee.employeeNumber, payrollNumber: employee.payrollNumber, fullName: employee.fullName, dept: employee.dept, position: employee.position, grade: employee.grade, dutyStation: employee.dutyStation, region: employee.region, isIntern: employee.isIntern }, departmentHead: departmentHead ? { id: departmentHead.id, name: departmentHead.name } : null });
  }
  const ids = [employee.id, employee.employeeNumber];
  const [workPlans, kpis, quarterlyTargets, ipis, appraisals, pips, comments, additionalAssignments, internAppraisals] = await Promise.all([
    prisma.workPlan.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.kPI.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.quarterlyTarget.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.individualPerformanceIndicator.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.appraisal.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.performanceImprovementPlan.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.performanceComment.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.additionalAssignment.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
    prisma.internAppraisal.findMany({ where: { employeeId: employee.id }, include: { performanceSubmission: true }, orderBy: { submittedAt: 'desc' } }),
  ]);
  const workPlanIds = workPlans.map(p => p.id);
  const appraisalIds = appraisals.map(a => a.id);
  const [tasks, ratings, checkIns] = await Promise.all([
    prisma.workPlanTask.findMany({ where: { workPlanId: { in: workPlanIds } }, orderBy: { createdAt: 'asc' } }),
    prisma.goalRating.findMany({ where: { appraisalId: { in: appraisalIds } } }),
    prisma.pIPCheckIn.findMany({ where: { pipId: { in: pips.map(p => p.id) } }, orderBy: { date: 'desc' } }),
  ]);
  return NextResponse.json({ employee, departmentHead: departmentHead ? { id: departmentHead.id, name: departmentHead.name } : null, workPlans, tasks, kpis, quarterlyTargets, ipis, appraisals, ratings, pips, checkIns, comments, additionalAssignments, internAppraisals });
}
