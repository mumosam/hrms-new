import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const programs = await prisma.trainingProgram.findMany({
      include: { enrollments: true },
      orderBy: [{ startDate: 'asc' }, { createdAt: 'desc' }],
    });
    const enrollmentIds = [...new Set(programs.flatMap(program => program.enrollments.map(enrollment => enrollment.employeeId)))];
    const employees = enrollmentIds.length ? await prisma.employee.findMany({ where: { OR: [
      { id: { in: enrollmentIds } }, { employeeNumber: { in: enrollmentIds } },
    ] }, select: { id: true, employeeNumber: true, fullName: true, dept: true } }) : [];
    const employeeById = new Map<string, typeof employees[number]>();
    for (const employee of employees) { employeeById.set(employee.id, employee); employeeById.set(employee.employeeNumber, employee); }
    const unmatchedIds = enrollmentIds.filter(id => !employeeById.has(id));
    const users = unmatchedIds.length ? await prisma.user.findMany({ where: { id: { in: unmatchedIds } }, select: { id: true, name: true, dept: true } }) : [];
    const userById = new Map(users.map(user => [user.id, user]));
    let result = programs.map(program => {
      let objectives: string[] = [];
      try { objectives = JSON.parse(program.objectives || '[]'); } catch { objectives = []; }
      return {
        ...program,
        start: program.startDate.toISOString().slice(0, 10),
        end: program.endDate.toISOString().slice(0, 10),
        objectives: Array.isArray(objectives) ? objectives : [],
        enrolled: program.enrollments.length,
        enrolledStaff: program.enrollments.map(enrollment => {
          const employee = employeeById.get(enrollment.employeeId);
          const user = userById.get(enrollment.employeeId);
          return { staffId: enrollment.employeeId, name: employee?.fullName || user?.name || enrollment.employeeId,
            dept: employee?.dept || user?.dept || '', enrolledDate: enrollment.enrolledDate.toISOString().slice(0, 10),
            completionStatus: enrollment.completionStatus };
        }),
      };
    });

    if (employeeId) {
      const enrollments = await prisma.trainingEnrollment.findMany({
        where: { employeeId }
      });
      result = result.map(p => ({
        ...p,
        isEnrolled: enrollments.some(e => e.programId === p.id),
        enrollmentStatus: enrollments.find(e => e.programId === p.id)?.completionStatus || null
      }));
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching training programs:', error);
    return NextResponse.json({ error: 'Failed to fetch training programs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    const dept = String(body.dept || '').trim();
    const trainer = String(body.trainer || '').trim();
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const capacity = Number(body.capacity);
    const cost = Number(body.cost);
    if (!title || !dept || !trainer || !body.startDate || !body.endDate || !body.venue || !body.description
      || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate
      || !Number.isInteger(capacity) || capacity < 1 || !Number.isFinite(cost) || cost < 0) {
      return NextResponse.json({ error: 'Complete all required training program fields with valid values.' }, { status: 400 });
    }
    const objectives = Array.isArray(body.objectives) ? body.objectives.map((value: unknown) => String(value).trim()).filter(Boolean) : [];
    const program = await prisma.trainingProgram.create({
      data: {
        title,
        dept,
        trainer,
        mode: String(body.mode || 'In-Person'),
        cost,
        capacity,
        enrolled: 0,
        startDate,
        endDate,
        status: body.status || 'Upcoming',
        venue: String(body.venue).trim(),
        description: String(body.description).trim(),
        objectives: JSON.stringify(objectives),
      }
    });

    return NextResponse.json({ ...program, start: program.startDate.toISOString().slice(0, 10), end: program.endDate.toISOString().slice(0, 10), objectives, enrolledStaff: [] }, { status: 201 });
  } catch (error) {
    console.error('Error creating training program:', error);
    return NextResponse.json({ error: 'Failed to create training program' }, { status: 500 });
  }
}
