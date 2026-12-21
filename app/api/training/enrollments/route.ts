import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-helper';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    
    console.log('GET /api/training/enrollments - employeeId:', employeeId);
    
    let where: any = {};
    if (employeeId) {
      where.employeeId = employeeId;
    }
    
    // Remove the include since it might not exist
    const enrollments = await prisma.trainingEnrollment.findMany({
      where
    });
    
    console.log('Found enrollments:', enrollments.length);
    
    return NextResponse.json(enrollments);
  } catch (error) {
    console.error('Error fetching training enrollments:', error);
    return NextResponse.json({ error: 'Failed to fetch training enrollments', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    if (!['hr', 'admin'].includes(String(actor.role || '').toLowerCase())) return NextResponse.json({ error: 'Only HR can manage program enrolments.' }, { status: 403 });
    const body = await request.json();
    
    if (!body.programId || !body.employeeId) {
      return NextResponse.json({ error: 'Missing programId or employeeId' }, { status: 400 });
    }
    
    const enrollment = await prisma.$transaction(async tx => {
      const program = await tx.trainingProgram.findUnique({ where: { id: String(body.programId) } });
      if (!program) throw new Error('TRAINING_PROGRAM_NOT_FOUND');
      const existing = await tx.trainingEnrollment.findUnique({ where: { programId_employeeId: { programId: String(body.programId), employeeId: String(body.employeeId) } } });
      if (existing) return existing;
      const count = await tx.trainingEnrollment.count({ where: { programId: String(body.programId) } });
      if (count >= program.capacity) throw new Error('TRAINING_PROGRAM_FULL');
      const created = await tx.trainingEnrollment.create({ data: {
        programId: String(body.programId), employeeId: String(body.employeeId), enrolledDate: new Date(),
        completionStatus: 'Enrolled',
      } });
      await tx.trainingProgram.update({ where: { id: program.id }, data: { enrolled: count + 1 } });
      return created;
    });
    return NextResponse.json(enrollment, { status: 201 });
  } catch (error) {
    console.error('Error creating training enrollment:', error);
    if (error instanceof Error && error.message === 'TRAINING_PROGRAM_NOT_FOUND') return NextResponse.json({ error: 'Training program not found.' }, { status: 404 });
    if (error instanceof Error && error.message === 'TRAINING_PROGRAM_FULL') return NextResponse.json({ error: 'This training program has reached capacity.' }, { status: 409 });
    return NextResponse.json({ error: 'Failed to create training enrollment', details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    if (!['hr', 'admin'].includes(String(actor.role || '').toLowerCase())) return NextResponse.json({ error: 'Only HR can manage program enrolments.' }, { status: 403 });
    const body = await request.json();
    const programId = String(body.programId || '');
    const employeeId = String(body.employeeId || '');
    if (!programId || !employeeId) return NextResponse.json({ error: 'Missing program or participant.' }, { status: 400 });
    const removed = await prisma.$transaction(async tx => {
      const existing = await tx.trainingEnrollment.findUnique({ where: { programId_employeeId: { programId, employeeId } } });
      if (!existing) return false;
      await tx.trainingEnrollment.delete({ where: { programId_employeeId: { programId, employeeId } } });
      const count = await tx.trainingEnrollment.count({ where: { programId } });
      await tx.trainingProgram.update({ where: { id: programId }, data: { enrolled: count } });
      return true;
    });
    if (!removed) return NextResponse.json({ error: 'Participant is not enrolled in this program.' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error removing training enrollment:', error);
    return NextResponse.json({ error: 'Failed to remove the participant from this training program.' }, { status: 500 });
  }
}
