import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const employeeId = searchParams.get('employeeId');
    const dept = searchParams.get('dept');
    const status = searchParams.get('status');
    const currentStage = searchParams.get('currentStage');
    
    console.log('GET /api/training/requests - employeeId:', employeeId);
    
    let where: any = dept ? { employee: { dept } } : {};
    
    if (employeeId) {
      // 🔥 FIX: Find the actual employee ID by employeeNumber or UUID
      const employee = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeNumber: employeeId },
            { id: employeeId }
          ]
        }
      });
      
      if (employee) {
        // Use the actual UUID from the employee record
        where.employeeId = employee.id;
        console.log(`✅ Found employee with UUID: ${employee.id} for employeeNumber: ${employeeId}`);
      } else {
        // If no employee found, try to find by employeeId as string
        console.log(`⚠️ No employee found for ID: ${employeeId}, using as-is`);
        where.employeeId = employeeId;
      }
    }
    
    if (status) {
      where.status = status;
    }
    
    if (currentStage) {
      where.currentStage = currentStage;
    }
    
    console.log('Query where clause:', where);
    
    const requests = await prisma.trainingRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { employee: { select: { fullName: true, dept: true, position: true, employeeNumber: true } } },
    });
    
    console.log('Found training requests:', requests.length);
    
    // If no requests found and we have an employeeId, try to find by email
    if (requests.length === 0 && employeeId) {
      console.log('🔄 No requests found, trying to find by employee email...');
      
      // Try to find the employee by email
      const employee = await prisma.employee.findFirst({
        where: {
          OR: [
            { employeeNumber: employeeId },
            { id: employeeId }
          ]
        }
      });
      
      if (employee && employee.email) {
        const emailRequests = await prisma.trainingRequest.findMany({
          where: {
            employeeEmail: employee.email
          },
          orderBy: { createdAt: 'desc' }
        });
        console.log(`Found ${emailRequests.length} requests by email: ${employee.email}`);
        return NextResponse.json(emailRequests);
      }
    }
    
    return NextResponse.json(requests);
  } catch (error) {
    console.error('Error fetching training requests:', error);
    return NextResponse.json(
      { error: 'Failed to fetch training requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value;
    if (!token) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    let actor: any;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'uwezo-hrms-super-secret-key-2026') as { userId?: string };
      actor = decoded.userId ? await prisma.user.findUnique({ where: { id: decoded.userId } }) : null;
    } catch { actor = null; }
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

    const body = await request.json();
    
    console.log('📝 Creating training request for employee:', body.employeeId);
    console.log('📝 Request data:', body);
    
    // Validate required fields
    if (!body.employeeId) {
      return NextResponse.json(
        { error: 'employeeId is required' },
        { status: 400 }
      );
    }
    
    if (!body.courseRequested) {
      return NextResponse.json(
        { error: 'courseRequested is required' },
        { status: 400 }
      );
    }
    if (!body.source || !body.priority || !body.targetYear) {
      return NextResponse.json({ error: 'Training source, priority and target year are required' }, { status: 400 });
    }
    
    // 🔥 FIX: Find or create the employee record
    let employeeId = body.employeeId;
    let employee = await prisma.employee.findFirst({
      where: {
        OR: [
          { employeeNumber: employeeId },
          { id: employeeId }
        ]
      }
    });

    // If not found, try to find by email
    if (!employee && body.employeeEmail) {
      employee = await prisma.employee.findFirst({
        where: {
          email: body.employeeEmail
        }
      });
    }

    const actorRole = actor.role?.toLowerCase();
    if (actorRole === 'employee' || actorRole === 'intern' || actorRole === 'hod') {
      const ownEmployee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
      if (!employee || !ownEmployee) return NextResponse.json({ error: 'Employee record not found' }, { status: 404 });
      const isSelf = employee.id === ownEmployee.id;
      const isDirectReport = employee.supervisorId === ownEmployee.id || employee.directSupervisor === ownEmployee.fullName;
      if (actorRole === 'hod' ? !isSelf : (!isSelf && !isDirectReport)) return NextResponse.json({ error: actorRole === 'hod' ? 'HODs can submit training requests only for themselves.' : 'You can only request training for yourself or a direct report.' }, { status: 403 });
    }

    // If still not found, create a new employee record
    if (!employee) {
      console.warn(`⚠️ Employee not found for ID: ${employeeId}, creating new employee record...`);
      
      // Try to get user from the User model
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { employeeId: employeeId },
            { email: body.employeeEmail },
            { employeeId: body.employeeId }
          ]
        }
      });

      // Determine employee name
      let fullName = body.employeeName || 'Unknown Employee';
      let firstName = fullName.split(' ')[0] || 'Unknown';
      let lastName = fullName.split(' ').slice(1).join(' ') || 'Employee';

      employee = await prisma.employee.create({
        data: {
          employeeNumber: employeeId,
          firstName: firstName,
          lastName: lastName,
          fullName: fullName,
          email: body.employeeEmail || `employee_${employeeId}@uwezo.go.ke`,
          gender: 'Other',
          dept: body.dept || 'General',
          position: body.position || 'Employee',
          joinDate: new Date(),
          employmentType: 'Permanent',
          isActive: true,
          isIntern: body.employeeType === 'Intern'
        }
      });
      
      console.log(`✅ Created new employee record with ID: ${employee.id}`);
    }

    // Use the actual employee ID from the database
    const actualEmployeeId = employee.id;

    // 🔥 FIX: Check for duplicate training request (same course, not rejected or completed)
    // Using case-insensitive comparison with `equals` and `mode` is not supported in SQLite
    // Instead, we'll fetch all requests and filter manually
    const allRequests = await prisma.trainingRequest.findMany({
      where: {
        employeeId: actualEmployeeId,
        status: {
          notIn: ['Rejected', 'Completed']
        }
      }
    });

    // Check for duplicate manually (case-insensitive)
    const existingRequest = allRequests.find(r => 
      r.courseRequested?.toLowerCase() === body.courseRequested?.toLowerCase()
    );

    if (existingRequest) {
      console.log(`⚠️ Duplicate request found for course: ${body.courseRequested}`);
      return NextResponse.json(
        { 
          error: `You already have a pending request for "${body.courseRequested}". Please wait for it to be processed.`,
          duplicate: true,
          existingRequest: existingRequest
        },
        { status: 409 }
      );
    }
    
    // ✅ ONLY include fields that exist in the schema
    const trainingRequest = await prisma.trainingRequest.create({
      data: {
        employeeId: actualEmployeeId, // Use the actual employee ID
        employeeEmail: body.employeeEmail || null,
        courseRequested: body.courseRequested,
        source: body.source,
        priority: body.priority,
        targetYear: Number(body.targetYear),
        justification: body.justification || '',
        trainingProvider: body.trainingProvider || '',
        trainingMode: body.trainingMode || 'Physical',
        regNo: body.regNo || '',
        estimatedCost: body.estimatedCost || 0,
        proformaInvoice: body.proformaInvoice || '',
        admissionLetter: body.admissionLetter || '',
        preferredStartDate: body.preferredStartDate ? new Date(body.preferredStartDate) : new Date(Number(body.targetYear), 0, 1),
        preferredEndDate: body.preferredEndDate ? new Date(body.preferredEndDate) : new Date(Number(body.targetYear), 11, 31),
        expectedOutcomes: body.expectedOutcomes || '',
        previousTraining: body.previousTraining || false,
        status: 'Submitted',
        currentStage: 'HR',
        dateSubmitted: new Date(),
        
        // Workflow fields (set to null/default initially)
        hrApprovedBy: null,
        hrApprovedOn: null,
        hosApprovedBy: null,
        hosApprovedOn: null,
        reviewComment: null,
        reviewedBy: null,
        reviewedOn: null,
        hodNotified: false,
        hodNotifiedOn: null,
      }
    });
    
    console.log('✅ Training request created:', trainingRequest.id);

    await sendApplicantWorkflowEmail({
      employeeId: actualEmployeeId,
      fallbackEmail: trainingRequest.employeeEmail,
      name: body.employeeName || employee.fullName,
      subject: 'Training request submitted',
      message: `Your training request for ${trainingRequest.courseRequested} was submitted to HR for review.`,
      link: '/employee/training',
    });

    // Notify HR so the request appears in its review queue immediately.
    try {
      const hrUsers = await prisma.user.findMany({ where: { role: { in: ['hr', 'HR', 'admin'] }, isActive: true }, select: { id: true } });
      if (hrUsers.length) await prisma.notification.createMany({ data: hrUsers.map(hr => ({
          userId: hr.id, title: 'Training need awaiting HR review',
          message: `${body.employeeName || 'An employee'} raised a ${body.priority} priority training need: ${body.courseRequested}.`,
          type: 'training', link: '/hr/training', referenceId: trainingRequest.id, referenceType: 'training_request',
        })) });
    } catch (notificationError) { console.error('Unable to notify HR about training need:', notificationError); }
    
    return NextResponse.json(trainingRequest, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating training request:', error);
    return NextResponse.json(
      { error: 'Failed to create training request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
