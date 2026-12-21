import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';

const jobGroupLetter = (employee: any) => String(employee.jobGroup || employee.grade || '').match(/\b([A-Z])\b/i)?.[1]?.toUpperCase() || '';
const formType = (employee: any) => jobGroupLetter(employee) >= 'J' ? 'Form PSC 37A' : 'Form PSC 37B';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const role = actor.role?.toLowerCase();
  const search = new URL(request.url).searchParams.get('search')?.trim() || '';
  if (['hr', 'admin'].includes(role || '')) {
    const archives = await prisma.performanceArchive.findMany({
      where: search ? { employee: { OR: [
        { fullName: { contains: search } }, { employeeNumber: { contains: search } }, { payrollNumber: { contains: search } },
      ] } } : {},
      include: { employee: { select: { id: true, fullName: true, employeeNumber: true, payrollNumber: true, position: true, dept: true, isIntern: true } } },
      orderBy: [{ period: 'desc' }, { employee: { fullName: 'asc' } }],
    });
    return NextResponse.json(archives);
  }
  if (!['employee', 'intern', 'hod', 'hos'].includes(role || '')) return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json([]);
  const archives = await prisma.performanceArchive.findMany({ where: { employeeId: employee.id }, orderBy: { period: 'desc' } });
  return NextResponse.json(archives);
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!['hr', 'admin'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only HR can close an appraisal cycle.' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const period = String(body.period || '').trim();
  if (!/^\d{4}\/\d{4}$/.test(period)) return NextResponse.json({ error: 'Select a valid financial year to close.' }, { status: 400 });
  if (body.confirmClosed !== true || !String(body.mpmcRemarks || '').trim() || !String(body.minuteReference || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(body.minuteDate || ''))) return NextResponse.json({ error: 'Confirm the cycle is closed and enter MPMC remarks, minute reference and minute date before archiving.' }, { status: 400 });

  try {
    const [staffAppraisals, internAppraisals] = await Promise.all([
      prisma.appraisal.findMany({ where: { period, status: 'ApprovedByHR' } }),
      prisma.internAppraisal.findMany({ where: { performanceSubmission: { status: 'ApprovedByHR' } }, include: { performanceSubmission: true } }),
    ]);
    const fyStart = Number(period.slice(0, 4));
    const from = new Date(fyStart, 6, 1);
    const to = new Date(fyStart + 1, 6, 1);
    const closedInternAppraisals = internAppraisals.filter(item => item.submittedAt >= from && item.submittedAt < to);
    const employeeIds = [...new Set([...staffAppraisals.map(item => item.employeeId), ...closedInternAppraisals.map(item => item.employeeId)])];
    if (!employeeIds.length) return NextResponse.json({ error: `No HR-approved appraisal records were found for ${period}.` }, { status: 409 });

    const employees = await prisma.employee.findMany({ where: { id: { in: employeeIds } } });
    const archives = [];
    for (const employee of employees) {
      const appraisal = staffAppraisals.filter(item => item.employeeId === employee.id);
      const internAppraisal = closedInternAppraisals.filter(item => item.employeeId === employee.id);
      const ids = [employee.id, employee.employeeNumber];
      const [workPlans, quarterlyActivities, assignments] = await Promise.all([
        prisma.workPlan.findMany({ where: { employeeId: { in: ids } } }),
        prisma.quarterlyTarget.findMany({ where: { employeeId: { in: ids }, year: fyStart } }),
        prisma.additionalAssignment.findMany({ where: { employeeId: { in: ids }, financialYear: period } }),
      ]);
      const snapshot = {
        formVersion: 1, period, cycleStatus: 'CLOSED', capturedAt: new Date().toISOString(),
        mpmc: { moderatedScore: body.moderatedScore || null, remarks: String(body.mpmcRemarks).trim(), minuteReference: String(body.minuteReference).trim(), minuteDate: String(body.minuteDate), chairperson: String(body.chairperson || ''), secretary: String(body.secretary || '') },
        employee: { id: employee.id, employeeNumber: employee.employeeNumber, payrollNumber: employee.payrollNumber, fullName: employee.fullName, position: employee.position, grade: employee.grade, dept: employee.dept, dutyStation: employee.dutyStation, region: employee.region, employmentType: employee.employmentType, isIntern: employee.isIntern },
        appraisals: appraisal, internAppraisals: internAppraisal.map(item => ({ ...item, performanceSubmission: undefined })),
        workPlans, quarterlyActivities, additionalAssignments: assignments,
      };
      archives.push({ employeeId: employee.id, period, formType: formType(employee), snapshotJson: JSON.stringify(snapshot), closedBy: actor.name || actor.id });
    }
    let archivedCount = 0;
    for (const item of archives) {
      const result = await prisma.performanceArchive.upsert({
        where: { employeeId_period: { employeeId: item.employeeId, period: item.period } },
        update: {},
        create: item,
      });
      if (result) archivedCount += 1;
    }
    return NextResponse.json({ period, archived: archivedCount, message: `${period} archive snapshots saved. Existing archived snapshots remain unchanged.` }, { status: 201 });
  } catch (error) {
    console.error('Could not close performance cycle:', error);
    return NextResponse.json({ error: 'Could not close the appraisal cycle.' }, { status: 500 });
  }
}
