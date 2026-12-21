// app/api/performance/department-targets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';
import { hodPasTargetChoices, hosDepartmentObjectives } from '@/lib/departmentObjectives';

async function requireHos(req: NextRequest) {
  const actor = await getPerformanceActor(req);
  if (!actor) return { error: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) };
  if (actor.role?.toLowerCase() !== 'hos') return { error: NextResponse.json({ error: 'Only the Head of Secretariat can manage departmental objectives.' }, { status: 403 }) };
  return { actor };
}

// GET - Fetch department targets
export async function GET(req: NextRequest) {
  try {
    const actor = await getPerformanceActor(req);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const dept = searchParams.get('dept');
    const all = searchParams.get('all') === '1';
    const role = actor.role?.toLowerCase();
    if (searchParams.get('picker') === '1') {
      if (!['hod', 'employee', 'intern', 'hr', 'admin', 'hos'].includes(role || '')) return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      if (['employee', 'intern'].includes(role || '')) {
        const employee = await findPerformanceEmployee(actor);
        if (!employee?.dept) return NextResponse.json([]);
        return NextResponse.json(await hodPasTargetChoices(employee.dept, searchParams.get('financialYear') || undefined));
      }
      if (!['hod', 'hr'].includes(role || '')) return NextResponse.json({ error: 'Access denied' }, { status: 403 });
      const choices = await hosDepartmentObjectives();
      return NextResponse.json(choices.map(choice => ({ id: choice.id, title: choice.title, description: choice.description, dept: choice.dept })));
    }
    if (searchParams.get('cascade') === '1') {
      if (role !== 'hod' || !actor.dept) return NextResponse.json({ error: 'Only a head of department can split departmental objectives.' }, { status: 403 });
      const [parents, children] = await Promise.all([
        prisma.departmentTarget.findMany({ where: { status: 'Active', parentId: null }, orderBy: [{ dept: 'asc' }, { title: 'asc' }] }),
        prisma.departmentTarget.findMany({ where: { status: 'Active', dept: actor.dept, parentId: { not: null } }, orderBy: { createdAt: 'desc' } }),
      ]);
      return NextResponse.json({ parents, children });
    }
    let department = dept || '';
    if (role === 'hod') {
      if (!actor.dept) return NextResponse.json({ error: 'Your HOD account has no department assigned.' }, { status: 403 });
      if (dept && dept !== actor.dept) return NextResponse.json({ error: 'Department access denied' }, { status: 403 });
      department = actor.dept;
    } else if (['employee', 'intern'].includes(role || '')) {
      const employee = await findPerformanceEmployee(actor);
      if (!employee?.dept) return NextResponse.json({ error: 'Your employee record has no department assigned.' }, { status: 403 });
      if (dept && dept !== employee.dept) return NextResponse.json({ error: 'Department access denied' }, { status: 403 });
      department = employee.dept;
    } else if (role === 'hr') {
      if (all) department = dept || '';
      else {
        if (!actor.dept) return NextResponse.json({ error: 'Your HR account has no department assigned.' }, { status: 403 });
        if (dept && dept !== actor.dept) return NextResponse.json({ error: 'Department access denied' }, { status: 403 });
        department = actor.dept;
      }
    } else if (!['admin', 'hos'].includes(role || '')) return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    if (all && !['hos', 'admin', 'hr'].includes(role || '')) return NextResponse.json({ error: 'Access denied' }, { status: 403 });

    const targets = await prisma.departmentTarget.findMany({
      where: {
        ...(department ? { dept: department } : {}),
        ...(role === 'hos' ? {} : { status: 'Active' }),
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(targets);
  } catch (error) {
    console.error('Error fetching department targets:', error);
    return NextResponse.json({ error: 'Failed to fetch targets' }, { status: 500 });
  }
}

// POST - Create a new department target
export async function POST(req: NextRequest) {
  try {
    const actor = await getPerformanceActor(req);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    const body = await req.json();
    if (actor.role?.toLowerCase() === 'hod') {
      const parent = body.parentId ? await prisma.departmentTarget.findUnique({ where: { id: String(body.parentId) } }) : null;
      if (!parent || parent.parentId || parent.status !== 'Active') return NextResponse.json({ error: 'Select an active departmental objective published by the Head of Secretariat.' }, { status: 400 });
      if (!actor.dept || !body.title || !body.description) return NextResponse.json({ error: 'A smaller departmental objective and its description are required.' }, { status: 400 });
      const target = await prisma.departmentTarget.create({
        data: {
          dept: actor.dept,
          title: String(body.title).trim(),
          description: String(body.description).trim(),
          quarter: parent.quarter,
          expectedOutcomes: String(body.expectedOutcomes || parent.expectedOutcomes || ''),
          deadline: parent.deadline,
          priority: parent.priority || 'Medium',
          measurableObjectives: String(body.measurableObjectives || ''),
          status: 'Active',
          createdBy: actor.name,
          parentId: parent.id,
        },
      });
      return NextResponse.json(target, { status: 201 });
    }
    if (actor.role?.toLowerCase() !== 'hos') return NextResponse.json({ error: 'Only the Head of Secretariat can create departmental objectives.' }, { status: 403 });
    const auth = { actor };
    const { 
      id, 
      title, 
      description, 
      quarter, 
      expectedOutcomes, 
      deadline, 
      priority, 
      measurableObjectives, 
      progress, 
      createdBy,
      employeeId
    } = body;

    if (!title || !description || !deadline) {
      return NextResponse.json(
        { error: 'Title, description, and deadline are required' },
        { status: 400 }
      );
    }

    const target = await prisma.departmentTarget.create({
      data: {
        id,
        dept: '',
        title,
        description,
        quarter,
        expectedOutcomes,
        deadline: new Date(deadline),
        priority: priority || 'Medium',
        measurableObjectives: measurableObjectives || '',
        progress: progress || 0,
        status: 'Active',
        createdBy: auth.actor.name || createdBy || null,
        employeeId: employeeId || null,
      },
    });

    return NextResponse.json(target, { status: 201 });
  } catch (error) {
    console.error('Error creating department target:', error);
    return NextResponse.json({ error: 'Failed to create target' }, { status: 500 });
  }
}

// PUT - Update a department target
export async function PUT(req: NextRequest) {
  try {
    const auth = await requireHos(req);
    if ('error' in auth) return auth.error;
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'Target ID is required' }, { status: 400 });
    }

    // Format date if present
    if (updateData.deadline) {
      updateData.deadline = new Date(updateData.deadline);
    }

    const target = await prisma.departmentTarget.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(target);
  } catch (error) {
    console.error('Error updating department target:', error);
    return NextResponse.json({ error: 'Failed to update target' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireHos(req);
    if ('error' in auth) return auth.error;
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Target ID is required' }, { status: 400 });
    await prisma.departmentTarget.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting department target:', error);
    return NextResponse.json({ error: 'Failed to delete target' }, { status: 500 });
  }
}
