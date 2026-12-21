import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, findSecretariatSupervisor, getPerformanceActor, isSupervisedByHos, notifyPerformanceSupervisor } from '@/lib/performanceAuth';

export async function POST(request: NextRequest) {
  try {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  if (!['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only staff can submit an appraisee evaluation.' }, { status: 403 });
  const employee = await findPerformanceEmployee(actor);
  if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body || !/^\d{4}\/\d{4}$/.test(String(body.financialYear || ''))) return NextResponse.json({ error: 'Select a valid financial year.' }, { status: 400 });
  const targets = Array.isArray(body.targets) ? body.targets : [];
  const training = Array.isArray(body.training) ? body.training : [];
  const scores = targets.map((row: any) => String(row.score ?? '').trim()).filter((score: string) => score !== '').map((score: string) => Number(score)).filter((score: number) => Number.isFinite(score));
  if (scores.some((score: number) => score < 0 || score > 100)) return NextResponse.json({ error: 'Performance scores must be between 0 and 100.' }, { status: 400 });
  const signature = String(body.signature || '');
  if (!signature.startsWith('data:image')) return NextResponse.json({ error: 'Draw your signature before saving.' }, { status: 400 });
  const scoreMean = scores.length ? scores.reduce((sum: number, score: number) => sum + score, 0) / scores.length : null;
  const period = String(body.financialYear);
  const action = body.action === 'submit' ? 'submit' : 'draft';
  const previous = await prisma.appraisal.findFirst({ where: { employeeId: employee.id, period, status: { in: ['AppraiseeEvaluationDraft', 'AppraiseeEvaluationSubmitted'] } }, orderBy: { updatedAt: 'desc' } });
  if (previous?.status === 'AppraiseeEvaluationSubmitted') return NextResponse.json({ error: 'This evaluation has already been submitted and is locked for supervisor grading.' }, { status: 409 });
  const signedAt = new Date();
  const payload = JSON.stringify({ formVersion: 1, targets, training, comments: String(body.comments || ''), coreValues: body.coreValues || {}, assignmentRatings: body.assignmentRatings || {}, signature, signedAt: signedAt.toISOString() });
  const submitted = action === 'submit';
  const data = { status: submitted ? 'AppraiseeEvaluationSubmitted' : 'AppraiseeEvaluationDraft', overallScore: scoreMean === null ? null : Math.round(scoreMean), selfScore: scoreMean, selfAssessmentComments: payload, submittedDate: submitted ? new Date() : null };
  const saved = previous
    ? await prisma.appraisal.update({ where: { id: previous.id }, data })
    : await prisma.appraisal.create({ data: { employeeId: employee.id, period, ...data } });
  const existingSign = await prisma.performanceSignoff.findUnique({ where: { employeeId_financialYear_document: { employeeId: employee.id, financialYear: period, document: 'appraisee' } } });
  if (existingSign) await prisma.performanceSignoff.update({ where: { id: existingSign.id }, data: { appraiseeSignature: signature, appraiseeSignedAt: signedAt } });
  else await prisma.performanceSignoff.create({ data: { employeeId: employee.id, financialYear: period, document: 'appraisee', appraiseeSignature: signature, appraiseeSignedAt: signedAt } });
  await notifyPerformanceSupervisor(employee, actor.role, `The ${period} appraisee evaluation was saved.`, saved.id);
  if (submitted) {
    try {
      const workflowSubmission = await prisma.performanceSubmission.create({ data: { employeeId: employee.id, submittedBy: employee.fullName, stage: 'report', status: 'ReportApproved', submittedAt: new Date(), approvedAt: new Date(), reviewedBy: 'Appraisee Evaluation' } });
      const supervisor = isSupervisedByHos(actor.role)
        ? await findSecretariatSupervisor()
        : employee.supervisorId
        ? await prisma.user.findFirst({ where: { id: employee.supervisorId, role: { in: ['hod', 'HOD'] }, dept: employee.dept, isActive: true }, select: { id: true } })
        : await prisma.user.findFirst({ where: { role: { in: ['hod', 'HOD'] }, dept: employee.dept || '', isActive: true }, select: { id: true }, orderBy: { createdAt: 'asc' } });
      const link = isSupervisedByHos(actor.role) ? '/hos/performance?section=supervisor' : '/hod/performance?section=appraisals&view=Pending%20Appraisals';
      if (supervisor) await prisma.notification.create({ data: { userId: supervisor.id, title: 'Appraisee evaluation submitted', message: `${employee.fullName} submitted their ${period} self-evaluation for supervisor assessment.`, type: 'performance', link, referenceId: workflowSubmission.id, referenceType: 'performance_submission' } });
    } catch (error) { console.error('Could not notify supervisor of appraisee evaluation:', error); }
  }
  return NextResponse.json(saved, { status: previous ? 200 : 201 });
  } catch (error) {
    console.error('Could not save appraisee evaluation:', error);
    return NextResponse.json({ error: 'Could not save appraisee evaluation.' }, { status: 500 });
  }
}
