import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-helper';
import { inspectTrainingFile } from '@/lib/trainingFileUtils';

export async function GET() {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    if (!['hr', 'admin'].includes(String(actor.role).toLowerCase())) return NextResponse.json({ error: 'Only HR can view all training records.' }, { status: 403 });
    const records = await prisma.trainingRecord.findMany({ orderBy: { completionDate: 'desc' } });
    return NextResponse.json(records.map(({ certFileUrl, reportFileUrl, ...record }) => {
      const certificate = inspectTrainingFile(certFileUrl);
      const report = inspectTrainingFile(reportFileUrl);
      return { ...record, hasCertFile: certificate.validCertificate, hasReportFile: report.validReport,
        invalidCertFile: certificate.exists && !certificate.validCertificate, invalidReportFile: report.exists && !report.validReport };
    }));
  } catch (error) {
    console.error('Error fetching training records:', error);
    return NextResponse.json({ error: 'Failed to fetch training records' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await request.json();
    const role = String(actor.role).toLowerCase();
    const isHR = ['hr', 'admin'].includes(role);
    if (!isHR && !['employee', 'intern', 'hod'].includes(role)) return NextResponse.json({ error: 'Not permitted to upload a certificate.' }, { status: 403 });
    const employee = await prisma.employee.findFirst({
      where: isHR
        ? { OR: [{ id: String(body.employeeId || '') }, { employeeNumber: String(body.employeeId || '') }] }
        : { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] },
    });
    if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
    if (!isHR && ![employee.id, employee.employeeNumber].includes(String(body.employeeId || ''))) {
      return NextResponse.json({ error: 'You can only upload certificates for your own completed training.' }, { status: 403 });
    }

    const courseName = String(body.courseName || '').trim();
    const certFileUrl = String(body.certFileUrl || '');
    const reportFileUrl = String(body.reportFileUrl || '');
    const trainingRequestId = String(body.trainingRequestId || '');
    if (!courseName || !body.completionDate || !trainingRequestId || !/^data:(application\/pdf|image\/(png|jpeg));base64,/i.test(certFileUrl) || !/^data:[^;,]+;base64,/i.test(reportFileUrl)) {
      return NextResponse.json({ error: 'Select an approved training, then attach its certificate (PDF, PNG or JPG) and training report.' }, { status: 400 });
    }
    if (certFileUrl.length > 8_000_000 || reportFileUrl.length > 16_000_000) return NextResponse.json({ error: 'Certificate must be 5 MB or smaller and report must be 10 MB or smaller.' }, { status: 413 });
    const certificateInspection = inspectTrainingFile(certFileUrl);
    const reportInspection = inspectTrainingFile(reportFileUrl);
    if (!certificateInspection.validCertificate || !reportInspection.validReport) return NextResponse.json({ error: 'The certificate or report is not a valid file. Choose the original document and try again.' }, { status: 400 });
    const completionDate = new Date(body.completionDate);
    if (Number.isNaN(completionDate.getTime())) return NextResponse.json({ error: 'Enter a valid completion date.' }, { status: 400 });
    const trainingRequest = await prisma.trainingRequest.findFirst({ where: { id: trainingRequestId, employeeId: { in: [employee.id, employee.employeeNumber] } } });
    if (!trainingRequest || trainingRequest.courseRequested.trim().toLowerCase() !== courseName.toLowerCase()) return NextResponse.json({ error: 'Approved training request was not found for this course.' }, { status: 404 });
    if (!isHR) {
      const approved = ['HR Approved', 'HOS Approved', 'Finance Approved'].includes(trainingRequest.status) || trainingRequest.currentStage === 'Complete';
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const endDate = new Date(trainingRequest.preferredEndDate); endDate.setHours(0, 0, 0, 0);
      if (!approved || endDate >= today) return NextResponse.json({ error: 'Certificate and report can be submitted after HR approval and after the allocated training dates have ended.' }, { status: 400 });
    }
    const existing = await prisma.trainingRecord.findFirst({ where: { trainingRequestId } });
    const data = {
      employeeId: employee.id,
      employeeName: employee.fullName,
      dept: employee.dept,
      courseName,
      provider: String(body.provider || '—'),
      completionDate,
      certStatus: 'Submitted',
      certUploadDate: new Date(),
      certFileUrl,
      trainingRequestId,
      reportFileUrl,
      reportUploadDate: new Date(),
      completionReportStatus: 'Submitted to HR',
      expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      hoursAwarded: Number(body.hoursAwarded) || 0,
      cost: Number(body.cost) || 0,
    };
    const record = existing
      ? await prisma.trainingRecord.update({ where: { id: existing.id }, data })
      : await prisma.trainingRecord.create({ data: { ...data, completionDate } });
    return NextResponse.json(record, { status: existing ? 200 : 201 });
  } catch (error) {
    console.error('Error saving training certificate:', error);
    return NextResponse.json({ error: 'Failed to save training certificate' }, { status: 500 });
  }
}
