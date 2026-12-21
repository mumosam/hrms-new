import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-helper';
import { calculateLeaveDays, LeaveTypeKey } from '@/app/hr/leave/leaveData';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const { id } = await params;
    
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id }
    });
    
    if (!leaveRequest) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    const role = String(actor.role).toLowerCase();
    if (!['hr', 'admin'].includes(role)) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
      const ownIds = new Set([actor.id, actor.employeeId, employee?.id, employee?.employeeNumber].filter(Boolean));
      if (!ownIds.has(leaveRequest.employeeId)) return NextResponse.json({ error: 'You can only view your own leave application.' }, { status: 403 });
    }
    
    const signature = await prisma.hROfficeConfig.findUnique({ where: { key: `leave_hos_signature_${id}` }, select: { value: true } });
    return NextResponse.json({ ...leaveRequest, hosSignature: signature?.value || null });
  } catch (error) {
    console.error('Error fetching leave request:', error);
    return NextResponse.json(
      { error: 'Failed to fetch leave request' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const { id } = await params;
    const data = await request.json();

    // Check if leave request exists
    const existing = await prisma.leaveRequest.findUnique({
      where: { id }
    });
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }

    const role = String(actor.role || '').toLowerCase();
    if (!['employee', 'intern', 'hod'].includes(role)) {
      return NextResponse.json({ error: 'Only the applicant can resubmit a leave application.' }, { status: 403 });
    }
    const actorEmployee = await prisma.employee.findFirst({
      where: { OR: [
        ...(actor.employeeId ? [{ id: String(actor.employeeId) }, { employeeNumber: String(actor.employeeId) }] : []),
        ...(actor.email ? [{ email: String(actor.email) }] : []),
      ] },
      select: { id: true, employeeNumber: true },
    });
    const applicantIds = new Set([actor.id, actor.employeeId, actorEmployee?.id, actorEmployee?.employeeNumber].filter(Boolean).map(String));
    if (!applicantIds.has(existing.employeeId)) {
      return NextResponse.json({ error: 'You can only resubmit your own leave application.' }, { status: 403 });
    }
    if (existing.status !== 'Pending Review' || !existing.reviewRequested) {
      return NextResponse.json({ error: 'This leave application is not awaiting applicant review.' }, { status: 409 });
    }

    const startDate = String(data.startDate || '').slice(0, 10);
    const endDate = String(data.endDate || '').slice(0, 10);
    if (!startDate || !endDate || endDate < startDate) {
      return NextResponse.json({ error: 'Enter a valid start date and end date.' }, { status: 400 });
    }
    if (!String(data.reason || '').trim()) return NextResponse.json({ error: 'Reason is required.' }, { status: 400 });
    if (!String(data.applicantSignature || '').trim()) return NextResponse.json({ error: 'Applicant signature is required.' }, { status: 400 });
    if (!String(data.salaryPaymentMethod || '').trim()) return NextResponse.json({ error: 'Salary payment instructions are required.' }, { status: 400 });
    if (data.salaryPaymentMethod === 'address' && !String(data.salaryPaymentAddress || '').trim()) return NextResponse.json({ error: 'Salary payment address is required.' }, { status: 400 });
    if (data.salaryPaymentMethod === 'payroll' && !String(data.salaryPaymentStation || '').trim()) return NextResponse.json({ error: 'Payroll station is required.' }, { status: 400 });
    if (['Sick', 'Maternity', 'Paternity', 'Adoption'].includes(existing.type) && !String(data.supportingDocumentName || '').trim()) {
      return NextResponse.json({ error: 'A supporting document is required for this leave type.' }, { status: 400 });
    }
    const days = calculateLeaveDays(startDate, endDate, existing.type as LeaveTypeKey, existing.employeeType === 'Intern');
    if (!days) return NextResponse.json({ error: 'The selected dates do not contain any eligible leave days.' }, { status: 400 });
    const reviewer = String(existing.reviewBy || '').toLowerCase();
    const status = reviewer.includes('hr') ? 'HOS Approved' : reviewer.includes('hos') && role === 'hod' ? 'HOD Approved' : 'Pending';

    const leaveRequest = await prisma.leaveRequest.update({
      where: { id },
      data: {
        startDate: new Date(`${startDate}T00:00:00.000Z`),
        endDate: new Date(`${endDate}T00:00:00.000Z`),
        days,
        reason: String(data.reason).trim(),
        status,
        submittedOn: new Date(),
        dutyDelegate: data.dutyDelegate || null,
        handoverNotes: data.handoverNotes || null,
        contactWhileAway: data.contactWhileAway || null,
        addressWhileAway: data.addressWhileAway || null,
        supportingDocumentName: data.supportingDocumentName || null,
        hasDocument: Boolean(data.supportingDocumentName),
        applicantSignature: data.applicantSignature,
        salaryPaymentMethod: data.salaryPaymentMethod,
        salaryPaymentAddress: data.salaryPaymentMethod === 'address' ? data.salaryPaymentAddress : null,
        salaryPaymentStation: data.salaryPaymentMethod === 'payroll' ? data.salaryPaymentStation : null,
        reviewRequested: false,
        reviewComment: null,
        reviewBy: null,
        reviewDate: null,
        reviewNewStart: null,
        reviewNewEnd: null,
        hodApprovedBy: status === 'HOD Approved' ? existing.hodApprovedBy : null,
        hodApprovedOn: status === 'HOD Approved' ? existing.hodApprovedOn : null,
        hosApprovedBy: status === 'HOS Approved' ? existing.hosApprovedBy : null,
        hosApprovedOn: status === 'HOS Approved' ? existing.hosApprovedOn : null,
        updatedAt: new Date(),
      },
    });

    try {
      const nextApprovers = status === 'HOD Approved'
        ? await prisma.user.findMany({ where: { role: { in: ['hos', 'HOS'] }, isActive: true }, select: { id: true } })
        : status === 'HOS Approved'
          ? await prisma.user.findMany({ where: { role: { in: ['hr', 'HR'] }, isActive: true }, select: { id: true } })
          : await prisma.user.findMany({ where: { role: { in: ['hod', 'HOD'] }, dept: existing.dept, isActive: true }, select: { id: true } });
      if (nextApprovers.length) await prisma.notification.createMany({ data: nextApprovers.map(approver => ({
          userId: approver.id,
          title: 'Leave application resubmitted for review',
          message: `${existing.employeeName} resubmitted ${existing.type} leave application ${existing.reference || existing.id}.`,
          type: 'leave',
          link: status === 'HOD Approved' ? '/hos/requests' : status === 'HOS Approved' ? '/hr/leave' : '/hod/requests',
          referenceId: existing.id,
          referenceType: 'leave_request',
          isRead: false,
        })) });
    } catch (notifyError) { console.error('Could not notify the next leave approver:', notifyError); }
    await sendApplicantWorkflowEmail({
      employeeId: leaveRequest.employeeId,
      name: leaveRequest.employeeName,
      subject: `Leave request ${leaveRequest.reference || leaveRequest.id} resubmitted`,
      message: 'Your revised leave application was resubmitted for approval.',
      link: `/leave/${encodeURIComponent(leaveRequest.id)}`,
    });

    return NextResponse.json(leaveRequest);

  } catch (error) {
    console.error('Error updating leave request:', error);
    return NextResponse.json(
      { error: 'Failed to update leave request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const existing = await prisma.leaveRequest.findUnique({
      where: { id }
    });
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      );
    }
    
    await prisma.leaveRequest.delete({
      where: { id }
    });
    
    return NextResponse.json({ success: true, message: 'Leave request deleted successfully' });
  } catch (error) {
    console.error('Error deleting leave request:', error);
    return NextResponse.json(
      { error: 'Failed to delete leave request' },
      { status: 500 }
    );
  }
}
