import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    
    if (!employeeId) {
      return NextResponse.json([], { status: 200 });
    }
    
    // Step 1: Get enrollments for this employee
    const enrollments = await prisma.trainingEnrollment.findMany({
      where: { employeeId }
    });
    
    if (enrollments.length === 0) {
      return NextResponse.json([]);
    }
    
    // Step 2: Get program IDs from enrollments
    const programIds = enrollments.map(e => e.programId);
    
    // Step 3: Fetch the programs separately
    const programs = await prisma.trainingProgram.findMany({
      where: {
        id: {
          in: programIds
        }
      }
    });
    
    // Step 4: Map programs to enrollments
    const programMap = Object.fromEntries(
      programs.map(p => [p.id, p])
    );
    
    // Step 5: Format the response
    const enrolledTrainings = enrollments
      .map(enrollment => {
        const program = programMap[enrollment.programId];
        if (!program) return null;
        
        const now = new Date();
        const startDate = new Date(program.startDate);
        const endDate = new Date(program.endDate);
        
        // Determine status
        let status = 'Enrolled';
        if (enrollment.completionStatus === 'Completed') {
          status = 'Completed';
        } else if (startDate > now) {
          status = 'Upcoming';
        } else if (startDate <= now && endDate >= now) {
          status = 'Ongoing';
        } else {
          status = 'Enrolled';
        }
        
        return {
          id: program.id,
          title: program.title,
          dept: program.dept,
          trainer: program.trainer,
          mode: program.mode,
          cost: program.cost,
          startDate: program.startDate,
          endDate: program.endDate,
          status: status,
          enrolledDate: enrollment.enrolledDate,
          completionStatus: enrollment.completionStatus,
          score: enrollment.score
        };
      })
      .filter(Boolean);
    
    return NextResponse.json(enrolledTrainings);
  } catch (error) {
    console.error('Error fetching enrolled trainings:', error);
    return NextResponse.json({ error: 'Failed to fetch enrolled trainings' }, { status: 500 });
  }
}