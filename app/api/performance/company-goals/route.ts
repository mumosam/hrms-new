import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { COMPANY_GOALS } from '@/app/hr/performance/performanceData';

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!['hr', 'admin', 'hod', 'hos', 'employee', 'intern'].includes(actor.role.toLowerCase())) return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  try {
    const rows = await prisma.companyGoal.findMany({ orderBy: [{ fiscalYear: 'desc' }, { createdAt: 'asc' }] });
    const byTitle = new Set(rows.map(goal => goal.title.toLowerCase()));
    const defaults = COMPANY_GOALS.filter(goal => !byTitle.has(goal.title.toLowerCase())).map(goal => ({ ...goal, createdBy: 'system' }));
    return NextResponse.json([...rows, ...defaults]);
  } catch (error) {
    console.error('Could not load organizational objectives:', error);
    return NextResponse.json({ error: 'Could not load organizational objectives' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!['hr', 'admin'].includes(actor.role.toLowerCase())) return NextResponse.json({ error: 'Only HR can create company goals' }, { status: 403 });
  try {
    const body = await request.json();
    if (!String(body.title || '').trim()) return NextResponse.json({ error: 'Goal title is required' }, { status: 400 });
    const goal = await prisma.companyGoal.create({ data: {
      kra: String(body.kra || 'Organizational Objective').trim(),
      title: String(body.title).trim(),
      description: String(body.description || '').trim(),
      target: String(body.target || '').trim(),
      fiscalYear: String(body.fiscalYear || '2025-2026'),
      createdBy: actor.id,
    } });
    return NextResponse.json(goal, { status: 201 });
  } catch (error) {
    console.error('Could not create company goal:', error);
    return NextResponse.json({ error: 'Could not save company goal' }, { status: 500 });
  }
}
