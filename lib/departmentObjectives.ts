import prisma from '@/lib/prisma';

const hodRoles = ['hod', 'HOD'];

export async function findDepartmentHodEmployee(dept: string) {
  const department = await prisma.department.findFirst({ where: { name: dept, isActive: true }, select: { hodId: true } });
  const hodUser = department?.hodId
    ? await prisma.user.findFirst({ where: { id: department.hodId, isActive: true }, select: { employeeId: true, email: true, role: true } })
    : await prisma.user.findFirst({ where: { role: { in: hodRoles }, dept, isActive: true }, select: { employeeId: true, email: true, role: true }, orderBy: { createdAt: 'asc' } });
  if (!hodUser || !hodRoles.includes(hodUser.role)) return null;
  const match = [
    ...(hodUser.employeeId ? [{ employeeNumber: hodUser.employeeId }, { id: hodUser.employeeId }] : []),
    ...(hodUser.email ? [{ email: hodUser.email }] : []),
  ];
  if (!match.length) return null;
  return prisma.employee.findFirst({ where: { OR: match, dept } });
}

function inFinancialYear(plan: { financialYear?: string | null; startDate?: Date | null }, financialYear: string) {
  if (plan.financialYear) return plan.financialYear === financialYear;
  if (!plan.startDate) return false;
  const year = Number(financialYear.slice(0, 4));
  const start = new Date(plan.startDate);
  return start >= new Date(year, 6, 1) && start < new Date(year + 1, 6, 1);
}

export async function hodPasTargetChoices(dept: string, financialYear?: string) {
  const hod = await findDepartmentHodEmployee(dept);
  if (!hod) return [];
  const plans = await prisma.workPlan.findMany({
    where: { employeeId: { in: [hod.id, hod.employeeNumber] } },
    orderBy: { createdAt: 'asc' },
  });
  return plans
    .filter(plan => !financialYear || inFinancialYear(plan, financialYear))
    .map(plan => ({
      id: plan.id,
      title: plan.target || plan.title || 'PAS target',
      description: plan.specificActivities || '',
      dept,
    }));
}

export async function hosDepartmentObjectives(dept?: string | null) {
  return prisma.departmentTarget.findMany({
    where: { status: 'Active', ...(dept ? { dept } : {}) },
    orderBy: [{ dept: 'asc' }, { title: 'asc' }],
  });
}

export async function linkedObjectiveIsAllowed(role: string, dept: string | null | undefined, linkedTargetId: string, financialYear?: string) {
  if (['employee', 'intern'].includes(role)) {
    if (!dept) return false;
    const choices = await hodPasTargetChoices(dept, financialYear);
    return choices.some(choice => choice.id === linkedTargetId);
  }
  if (['hod', 'hr'].includes(role)) {
    const choices = await hosDepartmentObjectives();
    return choices.some(choice => choice.id === linkedTargetId);
  }
  return false;
}
