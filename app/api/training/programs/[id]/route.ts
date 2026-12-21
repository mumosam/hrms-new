import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

type Context = { params: Promise<{ id: string }> | { id: string } };

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const body = await request.json();
    const existing = await prisma.trainingProgram.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Training program not found.' }, { status: 404 });

    const startDate = body.start !== undefined || body.startDate !== undefined ? new Date(body.startDate || body.start) : existing.startDate;
    const endDate = body.end !== undefined || body.endDate !== undefined ? new Date(body.endDate || body.end) : existing.endDate;
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
      return NextResponse.json({ error: 'Enter valid training start and end dates.' }, { status: 400 });
    }
    const data: Record<string, unknown> = { startDate, endDate };
    for (const key of ['title', 'dept', 'trainer', 'mode', 'status', 'venue', 'description'] as const) {
      if (body[key] !== undefined) data[key] = typeof body[key] === 'string' ? body[key].trim() : body[key];
    }
    if (body.capacity !== undefined) {
      const capacity = Number(body.capacity);
      if (!Number.isInteger(capacity) || capacity < 1) return NextResponse.json({ error: 'Capacity must be at least one.' }, { status: 400 });
      data.capacity = capacity;
    }
    if (body.cost !== undefined) {
      const cost = Number(body.cost);
      if (!Number.isFinite(cost) || cost < 0) return NextResponse.json({ error: 'Enter a valid training cost.' }, { status: 400 });
      data.cost = cost;
    }
    if (body.objectives !== undefined) data.objectives = JSON.stringify(Array.isArray(body.objectives) ? body.objectives.map((value: unknown) => String(value).trim()).filter(Boolean) : []);

    const program = await prisma.trainingProgram.update({ where: { id }, data: data as any });
    return NextResponse.json({ ...program, start: program.startDate.toISOString().slice(0, 10), end: program.endDate.toISOString().slice(0, 10), objectives: JSON.parse(program.objectives || '[]') });
  } catch (error) {
    console.error('Error updating training program:', error);
    return NextResponse.json({ error: 'Failed to update training program.' }, { status: 500 });
  }
}
