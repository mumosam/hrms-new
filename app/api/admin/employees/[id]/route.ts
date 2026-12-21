import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-helper';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    if (!['admin', 'hr'].includes(String(auth.user?.role || '').toLowerCase())) {
      return NextResponse.json({ error: 'Only HR or Admin can delete employee records.' }, { status: 403 });
    }
    const { id } = await params;
    const employee = await prisma.employee.findFirst({ where: { OR: [{ id }, { employeeNumber: id }] } });
    if (!employee) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }
    const identifiers = [employee.id, employee.employeeNumber, employee.email];
    const users = await prisma.user.findMany({
      where: { OR: [{ email: employee.email }, { employeeId: employee.employeeNumber }, { employeeId: employee.id }] },
      select: { id: true },
    });
    const userIds = users.map(user => user.id);

    const deletedRecords = await prisma.$transaction(async tx => {
      const leaveRequests = await tx.leaveRequest.findMany({ where: { employeeId: { in: identifiers } }, select: { id: true } });
      const workPlans = await tx.workPlan.findMany({ where: { employeeId: { in: identifiers } }, select: { id: true } });
      const pips = await tx.performanceImprovementPlan.findMany({ where: { employeeId: { in: identifiers } }, select: { id: true } });

      // Remove all dependent rows by database employee id as well as legacy
      // employee-number/email keys used by older versions of the portal.
      await tx.notification.deleteMany({ where: { userId: { in: [...identifiers, ...userIds] } } });
      await tx.trainingRequest.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.qualification.deleteMany({ where: { employeeId: employee.id } });
      await tx.employeePasswordResetRequest.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.trainingEnrollment.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.trainingEvaluation.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.trainingRecord.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.leaveComputationDownload.deleteMany({ where: { leaveRequestId: { in: leaveRequests.map(row => row.id) } } });
      await tx.leaveBalance.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.leaveRequest.deleteMany({ where: { employeeId: { in: identifiers } } });
      if (workPlans.length) await tx.workPlanTask.deleteMany({ where: { workPlanId: { in: workPlans.map(row => row.id) } } });
      await tx.workPlan.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.kPI.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.quarterlyTarget.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.individualPerformanceIndicator.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.performanceImprovementPlan.deleteMany({ where: { employeeId: { in: identifiers } } });
      if (pips.length) {
        const pipIds = pips.map(pip => pip.id);
        await tx.pIPCheckIn.deleteMany({ where: { pipId: { in: pipIds } } });
        await tx.pIPInitiation.deleteMany({ where: { pipId: { in: pipIds } } });
      }
      await tx.performanceComment.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.performanceVisibility.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.appraisal.deleteMany({ where: { employeeId: { in: identifiers } } });
      await tx.performanceSubmission.deleteMany({ where: { employeeId: employee.id } });
      await tx.user.deleteMany({ where: { id: { in: userIds } } });
      await tx.employee.delete({ where: { id: employee.id } });

      return { leaveRequests: leaveRequests.length, users: userIds.length };
    });

    return NextResponse.json({ success: true, message: 'Employee and associated data deleted successfully', deletedRecords });
    
  } catch (error) {
    console.error('Error deleting employee:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to delete employee' },
      { status: 500 }
    );
  }
}

// PUT endpoint for updating employee
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    console.log('Updating employee with ID:', id);
    
    const { fullName, email, phone, dept, position, employmentType, isActive, salary, dob, nationalId, kraPin } = body;
    
    // Find the employee
    let employee = await prisma.employee.findUnique({
      where: { id: id },
    });
    
    if (!employee) {
      employee = await prisma.employee.findUnique({
        where: { employeeNumber: id },
      });
    }
    
    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }
    
    // Update employee
    const updatedEmployee = await prisma.employee.update({
      where: { id: employee.id },
      data: {
        fullName: fullName || employee.fullName,
        email: email || employee.email,
        phone: phone !== undefined ? phone : employee.phone,
        dept: dept || employee.dept,
        position: position || employee.position,
        employmentType: employmentType || employee.employmentType,
        isActive: isActive !== undefined ? isActive : employee.isActive,
        salary: salary ? parseFloat(salary) : employee.salary,
        dob: dob ? new Date(dob) : employee.dob,
        nationalId: nationalId !== undefined ? nationalId : employee.nationalId,
        kraPin: kraPin !== undefined ? kraPin : employee.kraPin,
        updatedAt: new Date(),
      },
    });
    
    // Also update the user record
    await prisma.user.updateMany({
      where: { email: employee.email },
      data: {
        email: email || employee.email,
        name: fullName || employee.fullName,
        dept: dept || employee.dept,
        position: position || employee.position,
        isActive: isActive !== undefined ? isActive : employee.isActive,
      },
    });
    
    console.log('Employee updated successfully:', updatedEmployee.id);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Employee updated successfully',
      employee: updatedEmployee 
    });
  } catch (error) {
    console.error('Error updating employee:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update employee' },
      { status: 500 }
    );
  }
}

// GET endpoint for single employee
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    console.log('Fetching employee with ID:', id);
    
    let employee = await prisma.employee.findUnique({
      where: { id: id },
    });
    
    if (!employee) {
      employee = await prisma.employee.findUnique({
        where: { employeeNumber: id },
      });
    }
    
    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(employee);
  } catch (error) {
    console.error('Error fetching employee:', error);
    return NextResponse.json(
      { error: 'Failed to fetch employee' },
      { status: 500 }
    );
  }
}
