import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getPerformanceActor } from '@/lib/performanceAuth';
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await params;
    const appraisal = await prisma.appraisal.findUnique({ where: { id } });
    if (!appraisal) {
      return NextResponse.json({ error: 'Appraisal not found' }, { status: 404 });
    }
    return NextResponse.json(appraisal);
  } catch (error) {
    console.error('Error fetching appraisal:', error);
    return NextResponse.json({ error: 'Failed to fetch appraisal' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const appraisal = await prisma.appraisal.findUnique({ where: { id } });
  if (!appraisal) return NextResponse.json({ error: 'Appraisal not found.' }, { status: 404 });
  const role = actor.role?.toLowerCase();
  if (['employee','intern'].includes(role || '') && ['acknowledge','disagree'].includes(body.action)) {
    const own = await prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email || '' }] } });
    if (!own || own.id !== appraisal.employeeId || appraisal.status !== 'AwaitingApplicantAcknowledgement') return NextResponse.json({ error: 'This evaluation is not awaiting your acknowledgement.' }, { status: 409 });
    const disagree = body.action === 'disagree';
    if (disagree && !String(body.disagreement || '').trim()) return NextResponse.json({ error: 'Explain why you disagree with the agreed score.' }, { status: 400 });
    const updated = await prisma.appraisal.update({ where: { id }, data: { status: 'AwaitingCountersignature', appraiseeAcknowledgedAt: new Date(), appraiseeDisagrees: disagree, appraiseeDisagreement: disagree ? String(body.disagreement).trim() : null } });
    await prisma.performanceSubmission.updateMany({ where: { employeeId: own.id, status: 'AwaitingApplicantAcknowledgement' }, data: { status: 'AwaitingCountersignature' } });
    return NextResponse.json({ appraisal: updated, status: updated.status });
  }
  if (role === 'hos' && body.action === 'countersign') {
    if (appraisal.status !== 'AwaitingCountersignature' || !String(body.comments || '').trim()) return NextResponse.json({ error: 'Countersigning comments are required for a pending evaluation.' }, { status: 409 });
    const updated = await prisma.appraisal.update({ where: { id }, data: { status: 'SubmittedToHR', countersigningOfficer: actor.name, countersigningComments: String(body.comments).trim(), countersignedAt: new Date() } });
    await prisma.performanceSubmission.updateMany({ where: { employeeId: appraisal.employeeId, status: 'AwaitingCountersignature' }, data: { status: 'AppraisalSubmittedToHR', reviewedBy: actor.name, reviewedAt: new Date() } });
    return NextResponse.json(updated);
  }
  if (role === 'hos' && body.action === 'return') {
    if (!String(body.comments || '').trim()) return NextResponse.json({ error: 'Enter return comments.' }, { status: 400 });
    const updated = await prisma.appraisal.update({ where: { id }, data: { status: 'ReturnedByHOS', countersigningOfficer: actor.name, countersigningComments: String(body.comments).trim() } });
    await prisma.performanceSubmission.updateMany({ where: { employeeId: appraisal.employeeId, status: 'AwaitingCountersignature' }, data: { status: 'ReturnedByHOS', reviewComment: String(body.comments).trim() } });
    return NextResponse.json(updated);
  }
  if (['hr','admin'].includes(role || '') && ['moderate','return','close'].includes(body.action)) {
    if (body.action === 'return') {
      if (!String(body.comments || '').trim()) return NextResponse.json({ error: 'Enter an audit note before returning this appraisal.' }, { status: 400 });
      const updated = await prisma.appraisal.update({ where: { id }, data: { status: 'ReturnedByHR', mpmcRemarks: String(body.comments).trim() } });
      return NextResponse.json(updated);
    }
    if (body.action === 'moderate') {
      if (!String(body.minuteReference || '').trim() || !/^\d{4}-\d{2}-\d{2}$/.test(String(body.minuteDate || '')) || !String(body.mpmcRemarks || '').trim() || !String(body.finalAction || '').trim()) return NextResponse.json({ error: 'Minute reference, date, committee remarks and final HR action are required.' }, { status: 400 });
      const moderatedScore = body.moderatedScore === '' || body.moderatedScore == null ? null : Number(body.moderatedScore);
      if (moderatedScore !== null && (!Number.isFinite(moderatedScore) || moderatedScore < 0 || moderatedScore > 100)) return NextResponse.json({ error: 'Moderated score must be between 0 and 100.' }, { status: 400 });
      const updated = await prisma.appraisal.update({ where: { id }, data: { status: 'ApprovedByHR', mpmcModeratedScore: moderatedScore, mpmcMinuteReference: String(body.minuteReference), mpmcMinuteDate: new Date(`${body.minuteDate}T00:00:00`), mpmcRemarks: String(body.mpmcRemarks), mpmcFinalAction: String(body.finalAction) } });
      return NextResponse.json(updated);
    }
    const updated = await prisma.appraisal.update({ where: { id }, data: { cycleClosedAt: new Date(), status: 'CLOSED' } });
    return NextResponse.json(updated);
  }
  return NextResponse.json({ error: 'You are not permitted to perform this appraisal action.' }, { status: 403 });
}
