import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import jwt from 'jsonwebtoken';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

async function getActor(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'uwezo-hrms-super-secret-key-2026') as { userId?: string };
    return decoded.userId ? prisma.user.findUnique({ where: { id: decoded.userId } }) : null;
  } catch { return null; }
}

function toDate(value: string | null | undefined) {
  if (!value) return null;
  return new Date(value);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    
    const trainingRequest = await prisma.trainingRequest.findUnique({
      where: { id }
    });
    
    if (!trainingRequest) {
      return NextResponse.json(
        { error: 'Training request not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(trainingRequest);
  } catch (error) {
    console.error('Error fetching training request:', error);
    return NextResponse.json(
      { error: 'Failed to fetch training request' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const actor = await getActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    if (!['hr', 'admin'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only HR can make the final training request decision.' }, { status: 403 });
    const { id } = await params;
    const body = await request.json();

    console.log('📝 Updating training request:', id, body);

    // Check if request exists
    const existing = await prisma.trainingRequest.findUnique({
      where: { id }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Training request not found' },
        { status: 404 }
      );
    }

    const updated = await prisma.trainingRequest.update({
      where: { id },
      data: {
        // Basic fields
        employeeId: body.employeeId,
        employeeEmail: body.employeeEmail,
        courseRequested: body.courseRequested,
        source: body.source,
        priority: body.priority,
        targetYear: body.targetYear,
        justification: body.justification,
        trainingProvider: body.trainingProvider,
        trainingMode: body.trainingMode,
        regNo: body.regNo,
        estimatedCost: body.estimatedCost,
        proformaInvoice: body.proformaInvoice,
        admissionLetter: body.admissionLetter,
        preferredStartDate: body.preferredStartDate ? new Date(body.preferredStartDate) : undefined,
        preferredEndDate: body.preferredEndDate ? new Date(body.preferredEndDate) : undefined,
        expectedOutcomes: body.expectedOutcomes,
        previousTraining: body.previousTraining,
        
        // Status fields
        status: body.status,
        currentStage: body.currentStage,
        
        // ===== WORKFLOW FIELDS =====
        // HR Review fields
        hrApprovedBy: body.hrApprovedBy,
        hrApprovedOn: toDate(body.hrApprovedOn),
        
        // HOS Review fields
        hosApprovedBy: body.hosApprovedBy,
        hosApprovedOn: toDate(body.hosApprovedOn),
        
        // Review/Revision fields
        reviewComment: body.reviewComment,
        reviewedBy: body.reviewedBy,
        reviewedOn: toDate(body.reviewedOn),
        
        // HOD Notification fields
        hodNotified: body.hodNotified,
        hodNotifiedOn: toDate(body.hodNotifiedOn),
        
        // Existing fields
        hosDigitalSignatureId: body.hosDigitalSignatureId,
        hosComment: body.hosComment,
        financeApprovedBy: body.financeApprovedBy,
        financeApprovedOn: toDate(body.financeApprovedOn),
        rejectReason: body.rejectReason,
        rejectedBy: body.rejectedBy,
        rejectedStage: body.rejectedStage,
        assignedProgramId: body.assignedProgramId,
        computationDownloadedByHR: body.computationDownloadedByHR,
        computationDownloadedByEmployee: body.computationDownloadedByEmployee,
        updatedAt: new Date(),
      },
    });

    console.log('✅ Training request updated:', updated.id);

    if (['HR Approved', 'HR Review Requested', 'HOS Approved', 'HOS Review Requested'].includes(String(body.status))) {
      const employee = await prisma.employee.findUnique({ where: { id: existing.employeeId } });
      const applicant = employee ? await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber }, { email: employee.email }] } }) : null;
      if (applicant) {
        const approved = body.status === 'HR Approved' || body.status === 'HOS Approved';
        const review = String(body.status).toLowerCase().includes('review');
        if (approved || review) await prisma.notification.create({ data: {
          userId: applicant.id,
          title: approved ? 'Training request approved' : 'Training request needs review',
          message: approved ? `HR approved your training request for ${updated.courseRequested}.` : `HR requested a review of your training request for ${updated.courseRequested}: ${updated.reviewComment || 'Please review your request.'}`,
          type: 'training',
          link: '/employee/training-requests',
          referenceId: updated.id,
          referenceType: 'training_request',
        } });
      }
    }

    if (existing.status !== updated.status || (String(updated.status).toLowerCase().includes('review') && body.reviewComment && body.reviewComment !== existing.reviewComment)) {
      const isReview = String(updated.status).toLowerCase().includes('review');
      const message = isReview
        ? `${actor.name} requested a review of your training request for ${updated.courseRequested}.${updated.reviewComment ? ` Review note: ${updated.reviewComment}` : ''}`
        : updated.status === 'HR Approved'
          ? `HR has given the final approval for your training request for ${updated.courseRequested}.`
          : updated.status === 'HR Review Requested'
            ? `HR requested a review of your training request for ${updated.courseRequested}.${updated.reviewComment ? ` Review note: ${updated.reviewComment}` : ''}`
          : updated.status === 'HOS Approved'
            ? `Your training request for ${updated.courseRequested} has received final approval from the Head of Secretariat.`
            : updated.status === 'Rejected'
              ? `Your training request for ${updated.courseRequested} was not approved.${updated.rejectReason ? ` Reason: ${updated.rejectReason}` : ''}`
              : `Your training request for ${updated.courseRequested} moved to stage: ${updated.status}.`;
      await sendApplicantWorkflowEmail({ employeeId: existing.employeeId, fallbackEmail: updated.employeeEmail || existing.employeeEmail, subject: `Training request update: ${updated.status}`, message, link: '/employee/training' });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error('❌ Error updating training request:', error);
    return NextResponse.json(
      { error: 'Failed to update training request', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const actor = await getActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    if (!['employee', 'intern'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only the applicant can resubmit this request.' }, { status: 403 });
    const { id } = await params;
    const body = await request.json();
    const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
    const existing = await prisma.trainingRequest.findUnique({ where: { id } });
    if (!existing || !employee || existing.employeeId !== employee.id) return NextResponse.json({ error: 'Training request not found.' }, { status: 404 });
    const isReview = Boolean(existing.reviewComment) || String(existing.status).toLowerCase().includes('review');
    if (!isReview) return NextResponse.json({ error: 'This training request is not awaiting review.' }, { status: 409 });

    const courseRequested = String(body.courseRequested || '').trim();
    const trainingProvider = String(body.trainingProvider || '').trim();
    const trainingMode = String(body.trainingMode || '').trim();
    const regNo = String(body.regNo || '').trim();
    const justification = String(body.justification || '').trim();
    const expectedOutcomes = String(body.expectedOutcomes || '').trim();
    const estimatedCost = Number(body.estimatedCost);
    if (!courseRequested || !trainingProvider || !trainingMode || !regNo || !justification || !body.preferredStartDate || !body.preferredEndDate || !Number.isFinite(estimatedCost) || estimatedCost <= 0) {
      return NextResponse.json({ error: 'Complete all required training details before resubmitting.' }, { status: 400 });
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9/-]+$/.test(regNo)) return NextResponse.json({ error: 'Registration number must contain both letters and numbers.' }, { status: 400 });
    const startDate = new Date(body.preferredStartDate);
    const endDate = new Date(body.preferredEndDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) return NextResponse.json({ error: 'Enter valid training dates; the end date must not be before the start date.' }, { status: 400 });
    if (!String(body.proformaInvoice || '').startsWith('data:application/pdf;base64,') || !String(body.admissionLetter || '').startsWith('data:application/pdf;base64,')) {
      return NextResponse.json({ error: 'Attach both the proforma invoice and admission letter as PDFs.' }, { status: 400 });
    }

    const stage = ['HR', 'HOS'].includes(existing.currentStage) ? existing.currentStage : 'HR';
    const updated = await prisma.trainingRequest.update({ where: { id }, data: {
      courseRequested, trainingProvider, trainingMode, regNo, estimatedCost,
      proformaInvoice: body.proformaInvoice, admissionLetter: body.admissionLetter,
      preferredStartDate: startDate, preferredEndDate: endDate, justification, expectedOutcomes,
      previousTraining: Boolean(body.previousTraining), status: stage === 'HOS' ? 'HR Approved' : 'Submitted',
      currentStage: stage, reviewComment: null, reviewedBy: null, reviewedOn: null,
    } });
    try {
      await sendApplicantWorkflowEmail({ employeeId: employee.id, fallbackEmail: employee.email, name: employee.fullName, subject: 'Training request resubmitted', message: `Your training request for ${updated.courseRequested} has been updated and resubmitted for ${stage} review.`, link: '/employee/training-requests' });
    } catch (error) { console.error('Training resubmission email failed:', error); }
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Training request resubmission failed:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not resubmit training request.' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const actor = await getActor(request);
    if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    if (actor.role?.toLowerCase() === 'hod') return NextResponse.json({ error: 'HOD accounts have view-only access to training needs.' }, { status: 403 });
    const { id } = await params;
    
    const existing = await prisma.trainingRequest.findUnique({
      where: { id }
    });
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Training request not found' },
        { status: 404 }
      );
    }
    
    await prisma.trainingRequest.delete({
      where: { id }
    });
    
    return NextResponse.json({ 
      success: true, 
      message: 'Training request deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting training request:', error);
    return NextResponse.json(
      { error: 'Failed to delete training request' },
      { status: 500 }
    );
  }
}
