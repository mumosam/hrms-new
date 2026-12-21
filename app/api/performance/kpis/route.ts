import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    
    console.log('📡 Fetching KPIs for employee:', employeeId);
    
    let where: any = {};
    
    if (employeeId) {
      const employee = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeNumber: employeeId },
            { id: employeeId }
          ]
        }
      });
      
      if (employee) {
        where.employeeId = employee.id;
        console.log(`✅ Found employee with UUID: ${employee.id} for employeeNumber: ${employeeId}`);
      } else {
        console.log(`⚠️ No employee found for ID: ${employeeId}`);
        return NextResponse.json([]);
      }
    }
    
    const kpis = await prisma.kPI.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });
    
    console.log(`✅ Found ${kpis.length} KPIs`);
    
    return NextResponse.json(kpis);
  } catch (error) {
    console.error('Error fetching KPIs:', error);
    return NextResponse.json({ error: 'Failed to fetch KPIs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    console.log('📝 Creating KPI for employee:', body.employeeId);
    console.log('📝 Request data:', body);
    
    // Validate required fields
    if (!body.employeeId) {
      return NextResponse.json(
        { error: 'employeeId is required' },
        { status: 400 }
      );
    }
    
    if (!body.title) {
      return NextResponse.json(
        { error: 'title is required' },
        { status: 400 }
      );
    }
    
    if (!body.targetValue) {
      return NextResponse.json(
        { error: 'targetValue is required' },
        { status: 400 }
      );
    }
    
    // 🔥 Find the actual employee by employeeNumber or id
    let employee = await prisma.employee.findFirst({
      where: {
        OR: [
          { employeeNumber: body.employeeId },
          { id: body.employeeId }
        ]
      }
    });
    
    // If not found in Employee table, try to find in User table
    if (!employee) {
      console.warn(`⚠️ Employee not found for ID: ${body.employeeId}, checking User table...`);
      
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { employeeId: body.employeeId },
            { id: body.employeeId }
          ]
        }
      });
      
      if (user) {
        console.log(`✅ Found user: ${user.email} with employeeId: ${user.employeeId}`);
        console.log(`📝 Creating employee record from user data...`);
        
        employee = await prisma.employee.create({
          data: {
            employeeNumber: body.employeeId,
            firstName: user.name?.split(' ')[0] || 'Unknown',
            lastName: user.name?.split(' ').slice(1).join(' ') || 'Employee',
            fullName: user.name || 'Unknown Employee',
            email: user.email || `employee_${body.employeeId}@uwezo.go.ke`,
            gender: user.gender || 'Other',
            dept: user.dept || 'General',
            position: user.position || 'Employee',
            joinDate: new Date(),
            employmentType: 'Permanent',
            isActive: true,
            isIntern: user.isIntern || true
          }
        });
        
        console.log(`✅ Created new employee record with ID: ${employee.id}`);
      } else {
        console.warn(`⚠️ No user found for ID: ${body.employeeId}`);
        return NextResponse.json(
          { error: `Employee with ID ${body.employeeId} not found. Please create an employee record first.` },
          { status: 404 }
        );
      }
    }
    
    // Use the actual employee ID from the database (UUID)
    const actualEmployeeId = employee.id;
    
    console.log(`📝 Using employee UUID: ${actualEmployeeId}`);
    
    // 🔥 Verify the employee exists
    const employeeExists = await prisma.employee.findUnique({
      where: { id: actualEmployeeId }
    });
    
    if (!employeeExists) {
      console.error(`❌ Employee with ID ${actualEmployeeId} does not exist in database`);
      return NextResponse.json(
        { error: 'Employee not found in database' },
        { status: 404 }
      );
    }
    
    // 🔥 FIX: Handle linkedGoalId - check if it exists in CompanyGoal table
    let linkedGoalId = body.linkedGoalId || null;
    
    if (linkedGoalId) {
      const goalExists = await prisma.companyGoal.findUnique({
        where: { id: linkedGoalId }
      });
      
      if (!goalExists) {
        console.log(`⚠️ CompanyGoal with ID ${linkedGoalId} not found, setting to null`);
        linkedGoalId = null;
      }
    }
    
    // 🔥 FIX: Handle linkedWorkPlanId - check if it exists in WorkPlan table
    let linkedWorkPlanId = body.linkedWorkPlanId || null;
    
    if (linkedWorkPlanId) {
      const workPlanExists = await prisma.workPlan.findUnique({
        where: { id: linkedWorkPlanId }
      });
      
      if (!workPlanExists) {
        console.log(`⚠️ WorkPlan with ID ${linkedWorkPlanId} not found, setting to null`);
        linkedWorkPlanId = null;
      }
    }
    
    // 🔥 Create KPI with validated data
    const kpiData = {
      employeeId: actualEmployeeId,
      title: body.title,
      description: body.description || null,
      targetValue: body.targetValue,
      currentValue: body.currentValue || null,
      measurementMethod: body.measurementMethod || null,
      frequency: body.frequency || 'Quarterly',
      performanceScore: body.performanceScore || 0,
      progress: body.progress || 0,
      targetDeadline: body.targetDeadline ? new Date(body.targetDeadline) : null,
      linkedWorkPlanId: linkedWorkPlanId,
      linkedGoalId: linkedGoalId,
      detailsJson: body.detailsJson ? (typeof body.detailsJson === 'string' ? body.detailsJson : JSON.stringify(body.detailsJson)) : null,
    };
    
    console.log('📝 KPI data to create:', kpiData);
    
    const kpi = await prisma.kPI.create({
      data: kpiData
    });
    
    console.log(`✅ KPI created: ${kpi.id}`);
    
    return NextResponse.json(kpi, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating KPI:', error);
    
    // 🔥 Handle foreign key constraint errors
    if (error instanceof Error && error.message.includes('Foreign key constraint')) {
      return NextResponse.json(
        { error: 'Foreign key constraint failed. Please ensure the referenced records exist.' },
        { status: 400 }
      );
    }
    
    // 🔥 Handle unique constraint errors
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Duplicate KPI. Please check if this KPI already exists.' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to create KPI', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
