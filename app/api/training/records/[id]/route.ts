import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-helper';
import { inspectTrainingFile } from '@/lib/trainingFileUtils';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const { id } = await params;
    const record = await prisma.trainingRecord.findUnique({ where: { id } });
    if (!record) return NextResponse.json({ error: 'Training record not found.' }, { status: 404 });
    const role = String(actor.role).toLowerCase();
    const isHR = ['hr', 'admin'].includes(role);
    if (!isHR) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
      if (!['employee', 'intern', 'hod'].includes(role) || !employee || ![employee.id, employee.employeeNumber].includes(record.employeeId)) {
        return NextResponse.json({ error: 'You can only upload a certificate for your own training record.' }, { status: 403 });
      }
    }
    const body = await request.json();
    const certFileUrl = String(body.certFileUrl || '');
    const reportFileUrl = String(body.reportFileUrl || '');
    if (!/^data:(application\/pdf|image\/(png|jpeg));base64,/i.test(certFileUrl) || !/^data:[^;,]+;base64,/i.test(reportFileUrl)) return NextResponse.json({ error: 'Upload a PDF, PNG or JPG certificate and a training report.' }, { status: 400 });
    if (certFileUrl.length > 8_000_000 || reportFileUrl.length > 16_000_000) return NextResponse.json({ error: 'Certificate must be 5 MB or smaller and report must be 10 MB or smaller.' }, { status: 413 });
    const certificateInspection = inspectTrainingFile(certFileUrl);
    const reportInspection = inspectTrainingFile(reportFileUrl);
    if (!certificateInspection.validCertificate || !reportInspection.validReport) return NextResponse.json({ error: 'The certificate or report is not a valid file. Choose the original document and try again.' }, { status: 400 });
    if (!isHR) {
      const trainingRequest = record.trainingRequestId ? await prisma.trainingRequest.findUnique({ where: { id: record.trainingRequestId } }) : null;
      if (!trainingRequest || !(['HR Approved', 'HOS Approved', 'Finance Approved'].includes(trainingRequest.status) || trainingRequest.currentStage === 'Complete')) return NextResponse.json({ error: 'Only HR-approved training can be submitted.' }, { status: 403 });
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const endDate = new Date(trainingRequest.preferredEndDate); endDate.setHours(0, 0, 0, 0);
      if (endDate >= today) return NextResponse.json({ error: 'Submit completion documents after the allocated training dates have ended.' }, { status: 400 });
    }
    const updated = await prisma.trainingRecord.update({ where: { id }, data: {
      certStatus: 'Submitted', certUploadDate: new Date(), certFileUrl,
      reportFileUrl, reportUploadDate: new Date(), completionReportStatus: 'Submitted to HR',
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : record.expiryDate,
    } });
    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error updating training certificate:', error);
    return NextResponse.json({ error: 'Failed to save training certificate.' }, { status: 500 });
  }
}
