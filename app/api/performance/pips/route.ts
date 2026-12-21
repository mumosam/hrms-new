import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const status = searchParams.get('status');
    let where: any = status ? { status } : {};
    if (employeeId) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }] }, select: { id: true, employeeNumber: true } });
      if (!employee) return NextResponse.json([]);
      const role = actor.role?.toLowerCase();
      if (['employee', 'intern'].includes(role || '') && ![employee.id, employee.employeeNumber].includes(actor.employeeId || '')) return NextResponse.json({ error: 'You can only view your own PIPs.' }, { status: 403 });
      if (role === 'hod') {
        const inDept = await prisma.employee.findFirst({ where: { id: employee.id, dept: actor.dept || '' }, select: { id: true } });
        if (!inDept) return NextResponse.json({ error: 'PIP is outside your department.' }, { status: 403 });
      }
      where.employeeId = { in: [employeeId, employee?.id, employee?.employeeNumber].filter(Boolean) };
    } else if (['employee', 'intern'].includes(actor.role?.toLowerCase() || '')) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email || '' }] }, select: { id: true, employeeNumber: true } });
      if (!employee) return NextResponse.json([]);
      where.employeeId = { in: [employee.id, employee.employeeNumber] };
    } else if (actor.role?.toLowerCase() === 'hod') {
      const departmentStaff = await prisma.employee.findMany({ where: { dept: actor.dept || '' }, select: { id: true, employeeNumber: true } });
      where.employeeId = { in: departmentStaff.flatMap(employee => [employee.id, employee.employeeNumber]) };
    } else if (!['hr', 'admin'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
    
    const pips = await prisma.performanceImprovementPlan.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    
    // Get employee details for each PIP
    const employeeIds = pips.map(p => p.employeeId).filter(Boolean);
    const employees = await prisma.employee.findMany({
      where: { OR: [{ employeeNumber: { in: employeeIds } }, { id: { in: employeeIds } }] },
      select: { id: true, employeeNumber: true, fullName: true, dept: true, directSupervisor: true }
    });
    
    const employeeMap = new Map();
    employees.forEach(emp => {
      employeeMap.set(emp.employeeNumber, emp);
      employeeMap.set(emp.id, emp);
    });
    
    // Format PIPs with all required fields
    const formattedPips = pips.map(pip => {
      const employee = employeeMap.get(pip.employeeId);
      
      return {
        id: pip.id,
        employeeId: pip.employeeId,
        employeeName: employee?.fullName || '',
        dept: employee?.dept || '',
        triggerRating: pip.triggerRating,
        appraisalPeriod: pip.appraisalPeriod,
        startDate: pip.startDate.toISOString().split('T')[0],
        endDate: pip.endDate.toISOString().split('T')[0],
        duration: pip.duration,
        improvementAreas: JSON.parse(pip.improvementAreas || '[]'),
        actionPlan: pip.actionPlan,
        successMetrics: pip.successMetrics,
        status: pip.status,
        hod: pip.supervisor || employee?.directSupervisor || 'HOD',
        checkIns: [],
        detailsJson: pip.detailsJson || '{}',
        aiGenerated: false
      };
    });
    
    return NextResponse.json(formattedPips);
  } catch (error) {
    console.error('Error fetching PIPs:', error);
    return NextResponse.json({ error: 'Failed to fetch PIPs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await getPerformanceActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    if (actor.role?.toLowerCase() !== 'hod') return NextResponse.json({ error: 'Only an HOD can initiate a performance improvement plan.' }, { status: 403 });
    const body = await request.json();
    
    let employeeName = '';
    let dept = '';
    let supervisor = body.supervisor;
    let resolvedEmployeeId = body.employeeId;
    
    if (body.employeeId) {
      const employee = await prisma.employee.findFirst({
        where: { OR: [{ employeeNumber: body.employeeId }, { id: body.employeeId }] },
        select: { id: true, employeeNumber: true, fullName: true, dept: true, directSupervisor: true }
      });
      if (employee) {
        resolvedEmployeeId = employee.employeeNumber;
        employeeName = employee.fullName;
        dept = employee.dept;
        if (!supervisor) {
          supervisor = employee.directSupervisor || 'HOD';
        }
      }
    }
    
    const employee = await prisma.employee.findFirst({ where: { OR: [{ id: String(body.employeeId || '') }, { employeeNumber: String(body.employeeId || '') }] } });
    if (!employee || employee.dept !== actor.dept) return NextResponse.json({ error: 'The employee must be in your department.' }, { status: 404 });
    const recentAppraisal = await prisma.appraisal.findFirst({ where: { employeeId: employee.id }, orderBy: { createdAt: 'desc' } });
    const lowRatingTrigger = recentAppraisal?.overallRating != null && recentAppraisal.overallRating <= 2;
    const requestReason = String(body.initiationReason || '').trim();
    if (!lowRatingTrigger && !requestReason) return NextResponse.json({ error: 'A PIP can only be started after a low appraisal rating (2/5 or below) or an explicit HOD request with a reason.' }, { status: 409 });
    if (!body.startDate || !body.endDate || !body.duration || !body.actionPlan) return NextResponse.json({ error: 'Provide the PIP dates, duration and action plan.' }, { status: 400 });
    let pipDetails: Record<string, unknown> = {};
    try {
      const parsed = typeof body.detailsJson === 'string' ? JSON.parse(body.detailsJson || '{}') : body.detailsJson;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) pipDetails = parsed;
    } catch { /* Ignore malformed legacy detail JSON. */ }
    pipDetails = Object.fromEntries(Object.entries(pipDetails).filter(([key]) => !['success criteria', 'final outcome'].includes(key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_-]/g, ' ').trim())));

    const pip = await prisma.performanceImprovementPlan.create({
      data: {
        employeeId: resolvedEmployeeId,
        triggerRating: lowRatingTrigger ? recentAppraisal!.overallRating! : 0,
        appraisalPeriod: body.appraisalPeriod || recentAppraisal?.period || 'HOD initiated plan',
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        duration: body.duration,
        improvementAreas: JSON.stringify(body.improvementAreas || []),
        actionPlan: body.actionPlan,
        successMetrics: '',
        status: 'RequestedFromApplicant',
        supervisor: supervisor,
        detailsJson: JSON.stringify(pipDetails),
      }
    });

    await prisma.pIPInitiation.create({ data: {
      pipId: pip.id,
      initiatedByRole: actor.role,
      initiatedById: actor.id,
      triggerType: lowRatingTrigger ? 'LOW_APPRAISAL_RATING' : 'HOD_REQUEST',
      triggerDetails: lowRatingTrigger ? `Latest appraisal rating: ${recentAppraisal!.overallRating}/5` : requestReason,
    } });
    try {
      const applicant = await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber }, { email: employee.email }] }, select: { id: true } });
      if (applicant) await prisma.notification.create({ data: { userId: applicant.id, title: 'Performance improvement plan requested', message: 'Your HOD requested a performance improvement plan. Complete the requested information and submit it back to your HOD.', type: 'performance', link: employee.isIntern ? '/intern/performance' : '/employee/performance', referenceId: pip.id, referenceType: 'performance_improvement_plan' } });
      await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: 'Performance improvement plan requested', message: 'Your HOD requested a performance improvement plan. Complete the requested information in your performance module and submit it back to your HOD.', link: employee.isIntern ? '/intern/performance' : '/employee/performance' });
    } catch (error) { console.error('Unable to notify applicant about PIP request:', error); }
    
    return NextResponse.json({
      id: pip.id,
      employeeId: pip.employeeId,
      employeeName: employeeName,
      dept: dept,
      triggerRating: pip.triggerRating,
      appraisalPeriod: pip.appraisalPeriod,
      startDate: pip.startDate.toISOString().split('T')[0],
      endDate: pip.endDate.toISOString().split('T')[0],
      duration: pip.duration,
      improvementAreas: JSON.parse(pip.improvementAreas || '[]'),
      actionPlan: pip.actionPlan,
      successMetrics: pip.successMetrics,
      status: pip.status,
      hod: supervisor,
      checkIns: [],
      detailsJson: pip.detailsJson || '{}',
      aiGenerated: false
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating PIP:', error);
    return NextResponse.json({ error: 'Failed to create PIP' }, { status: 500 });
  }
}
