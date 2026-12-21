import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { findPerformanceEmployee, getPerformanceActor } from '@/lib/performanceAuth';

const documents = ['workplan', 'quarterly', 'appraisee'];

async function canSupervise(actor: { role?: string | null; dept?: string | null; name?: string | null }, employee: { id: string; dept?: string | null; email?: string | null; employeeNumber?: string | null }) {
  const role = actor.role?.toLowerCase() || '';
  if (role === 'hos') {
    const account = await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber || '' }, { employeeId: employee.id }, { email: employee.email || '' }] }, select: { role: true } });
    return ['hod', 'hr'].includes(account?.role?.toLowerCase() || '');
  }
  if (role === 'hod') return Boolean(actor.dept) && actor.dept === employee.dept;
  return false;
}

export async function GET(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const document = params.get('document') || '';
  const financialYear = params.get('financialYear') || '';
  if (!documents.includes(document) || !/^\d{4}\/\d{4}$/.test(financialYear)) return NextResponse.json({ error: 'A document and financial year are required.' }, { status: 400 });
  const requestedId = params.get('employeeId');
  const own = await findPerformanceEmployee(actor);
  let employee = own;
  if (requestedId && requestedId !== own?.id && requestedId !== own?.employeeNumber) {
    employee = await prisma.employee.findFirst({ where: { OR: [{ id: requestedId }, { employeeNumber: requestedId }] } });
    if (!employee || !(await canSupervise(actor, employee))) return NextResponse.json({ error: 'Staff member not found.' }, { status: 404 });
  }
  if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
  const signoff = await prisma.performanceSignoff.findUnique({ where: { employeeId_financialYear_document: { employeeId: employee.id, financialYear, document } } });
  return NextResponse.json(signoff || { employeeId: employee.id, financialYear, document });
}

export async function POST(request: NextRequest) {
  const actor = await getPerformanceActor(request);
  if (!actor) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const document = String(body?.document || '');
  const financialYear = String(body?.financialYear || '');
  if (!documents.includes(document) || !/^\d{4}\/\d{4}$/.test(financialYear)) return NextResponse.json({ error: 'A document and financial year are required.' }, { status: 400 });
  const requestedId = body?.employeeId ? String(body.employeeId) : '';
  const own = await findPerformanceEmployee(actor);
  const supervising = requestedId && requestedId !== own?.id && requestedId !== own?.employeeNumber;
  const employee = supervising
    ? await prisma.employee.findFirst({ where: { OR: [{ id: requestedId }, { employeeNumber: requestedId }] } })
    : own;
  if (!employee) return NextResponse.json({ error: 'Employee record not found.' }, { status: 404 });
  const existing = await prisma.performanceSignoff.findUnique({ where: { employeeId_financialYear_document: { employeeId: employee.id, financialYear, document } } });
  const comment = String(body?.comment || '').trim();
  const drawn = String(body?.signature || '');
  if (!drawn.startsWith('data:image')) return NextResponse.json({ error: 'Draw your signature before saving.' }, { status: 400 });
  const signature = drawn;
  if (supervising) {
    if (!(await canSupervise(actor, employee))) return NextResponse.json({ error: 'You do not supervise this officer.' }, { status: 403 });
    const supervisorData = { supervisorSignature: signature, supervisorSignedAt: new Date(), supervisorComment: comment || existing?.supervisorComment || null };
    const saved = existing
      ? await prisma.performanceSignoff.update({ where: { id: existing.id }, data: supervisorData })
      : await prisma.performanceSignoff.create({ data: { employeeId: employee.id, financialYear, document, ...supervisorData } });
    return NextResponse.json(saved);
  }
  if (!['employee', 'intern', 'hod', 'hr'].includes(actor.role?.toLowerCase() || '')) return NextResponse.json({ error: 'Only the appraisee can sign this record.' }, { status: 403 });
  const data = { appraiseeSignature: signature, appraiseeSignedAt: new Date(), appraiseeComment: comment || existing?.appraiseeComment || null };
  const saved = existing
    ? await prisma.performanceSignoff.update({ where: { id: existing.id }, data })
    : await prisma.performanceSignoff.create({ data: { employeeId: employee.id, financialYear, document, ...data } });
  return NextResponse.json(saved);
}
