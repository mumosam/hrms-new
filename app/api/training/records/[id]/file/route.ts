import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-helper';
import { inspectTrainingFile } from '@/lib/trainingFileUtils';

type RouteContext = { params: Promise<{ id: string }> | { id: string } };

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const actor = await getCurrentUser();
    if (!actor) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

    const { id } = await params;
    const kind = request.nextUrl.searchParams.get('kind');
    if (kind !== 'certificate' && kind !== 'report') return NextResponse.json({ error: 'Choose a certificate or report file.' }, { status: 400 });

    const record = await prisma.trainingRecord.findUnique({ where: { id }, select: {
      id: true, employeeId: true, employeeName: true, courseName: true, certFileUrl: true, reportFileUrl: true,
    } });
    if (!record) return NextResponse.json({ error: 'Training record not found.' }, { status: 404 });

    const role = String(actor.role || '').toLowerCase();
    const isHR = ['hr', 'admin'].includes(role);
    if (!isHR) {
      const employee = await prisma.employee.findFirst({ where: { OR: [
        { id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email },
      ] }, select: { id: true, employeeNumber: true } });
      if (!['employee', 'intern', 'hod'].includes(role) || !employee || ![employee.id, employee.employeeNumber].includes(record.employeeId)) {
        return NextResponse.json({ error: 'You cannot access this training file.' }, { status: 403 });
      }
    }

    const dataUrl = kind === 'certificate' ? record.certFileUrl : record.reportFileUrl;
    const inspection = inspectTrainingFile(dataUrl);
    if (!inspection.bytes) return NextResponse.json({ error: 'The requested training file is unavailable or invalid.' }, { status: 404 });
    if (inspection.bytes.byteLength === 0) return NextResponse.json({ error: 'The saved training file is empty.' }, { status: 422 });
    const mimeType = inspection.detectedMime || inspection.declaredMime || 'application/octet-stream';
    if (kind === 'certificate' && !inspection.validCertificate) {
      return NextResponse.json({ error: 'The certificate file type is invalid.' }, { status: 415 });
    }
    if (mimeType === 'application/pdf' && !inspection.validReport) {
      return NextResponse.json({ error: 'The saved file is not a valid PDF. Please upload the original document again.' }, { status: 422 });
    }
    const bytes = inspection.bytes;
    const safeCourse = record.courseName.replace(/[^a-z0-9_-]+/gi, '_').slice(0, 80) || 'training';
    const extension = mimeType === 'application/pdf' ? 'pdf' : mimeType === 'image/png' ? 'png' : mimeType === 'image/jpeg' ? 'jpg' : 'file';
    const filename = `${safeCourse}_${kind}.${extension}`;
    const canDisplayInline = ['application/pdf', 'image/png', 'image/jpeg'].includes(mimeType);

    return new NextResponse(bytes.buffer, { status: 200, headers: {
      'Content-Type': mimeType,
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `${canDisplayInline ? 'inline' : 'attachment'}; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    } });
  } catch (error) {
    console.error('Unable to serve training completion file:', error);
    return NextResponse.json({ error: 'Unable to open the training file.' }, { status: 500 });
  }
}
