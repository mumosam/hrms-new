import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';

export async function getPerformanceActor(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value;
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'uwezo-hrms-super-secret-key-2026') as { userId?: string };
    if (!decoded.userId) return null;
    return await prisma.user.findUnique({ where: { id: decoded.userId } });
  } catch { return null; }
}

export async function findPerformanceEmployee(actor: { employeeId: string | null; email: string } | null) {
  if (!actor) return null;
  return prisma.employee.findFirst({ where: { OR: [{ id: actor.employeeId || '' }, { employeeNumber: actor.employeeId || '' }, { email: actor.email }] } });
}

export const OWN_PERFORMANCE_ROLES = ['employee', 'intern', 'hod', 'hr'];

export function isSupervisedByHos(role?: string | null) {
  return ['hod', 'hr'].includes((role || '').toLowerCase());
}

export async function findSecretariatSupervisor() {
  return prisma.user.findFirst({
    where: { role: { in: ['hos', 'HOS'] }, isActive: true },
    select: { id: true, name: true },
    orderBy: { createdAt: 'asc' },
  });
}

export async function notifyPerformanceSupervisor(employee: { id: string; fullName: string; dept?: string | null; supervisorId?: string | null }, actorRole: string | null | undefined, summary: string, referenceId?: string) {
  try {
    const supervisedByHos = isSupervisedByHos(actorRole);
    const link = supervisedByHos ? '/hos/performance?section=supervisor' : '/hod/performance?section=appraisals&view=Pending%20Appraisals';
    let recipients: { id: string }[] = [];
    if (supervisedByHos) {
      recipients = await prisma.user.findMany({ where: { role: { in: ['hos', 'HOS'] }, isActive: true }, select: { id: true } });
    } else {
      const assigned = employee.supervisorId
        ? await prisma.user.findFirst({ where: { id: employee.supervisorId, role: { in: ['hod', 'HOD'] }, isActive: true }, select: { id: true } })
        : null;
      recipients = assigned ? [assigned] : await prisma.user.findMany({ where: { role: { in: ['hod', 'HOD'] }, dept: employee.dept || '', isActive: true }, select: { id: true } });
    }
    if (!recipients.length) return;
    await prisma.notification.createMany({
      data: recipients.map(user => ({
        userId: user.id,
        title: 'Staff performance updated',
        message: `${employee.fullName} saved performance your supervision can see. ${summary}`,
        type: 'performance',
        link,
        referenceId: referenceId || employee.id,
        referenceType: 'performance_record',
      })),
    });
  } catch (error) {
    console.error('Could not notify the performance supervisor:', error);
  }
}

export function performanceHome(role?: string | null, isIntern?: boolean) {
  const normalized = (role || '').toLowerCase();
  if (normalized === 'hod') return '/hod/performance?section=hod&view=Individual%20Targets';
  if (normalized === 'hr') return '/hr/performance?section=staff';
  if (normalized === 'hos') return '/hos/performance?section=objectives';
  if (normalized === 'intern' || isIntern) return '/intern/performance?section=individual-targets';
  return '/employee/performance?section=individual-targets';
}
