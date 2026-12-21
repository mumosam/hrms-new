import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { inspectTrainingFile } from '@/lib/trainingFileUtils';

export async function GET(request: NextRequest) {
  try {
    const params = new URL(request.url).searchParams;
    const employeeId = params.get('employeeId');
    const dept = params.get('dept');
    let employees: any[] = [];
    if (dept) employees = await prisma.employee.findMany({ where: { dept, isActive: true }, select: { id: true, employeeNumber: true, fullName: true, email: true, dept: true, position: true } });
    else if (employeeId) {
      const employee = await prisma.employee.findFirst({ where: { OR: [{ id: employeeId }, { employeeNumber: employeeId }, { email: employeeId }] } });
      if (employee) {
        employees = [{ id: employee.id, employeeNumber: employee.employeeNumber, fullName: employee.fullName, email: employee.email, dept: employee.dept, position: employee.position }];
      }
    }
    const ids = [...new Set(employees.flatMap(e => [e.id, e.employeeNumber].filter(Boolean)))];
    if (!ids.length) return NextResponse.json({ employees: [], requests: [], records: [], enrollments: [], courses: [] });
    const [requests, records, enrollments, courses] = await Promise.all([
      prisma.trainingRequest.findMany({ where: { employeeId: { in: ids } }, orderBy: { createdAt: 'desc' } }),
      prisma.trainingRecord.findMany({ where: { employeeId: { in: ids } }, orderBy: { completionDate: 'desc' } }),
      prisma.trainingEnrollment.findMany({ where: { employeeId: { in: ids } }, include: { program: true }, orderBy: { enrolledDate: 'desc' } }),
      prisma.trainingProgram.findMany({ orderBy: { startDate: 'asc' } }),
    ]);
    const safeRecords = records.map(({ certFileUrl, reportFileUrl, ...record }) => {
      const certificate = inspectTrainingFile(certFileUrl);
      const report = inspectTrainingFile(reportFileUrl);
      return { ...record, hasValidCertificate: certificate.validCertificate, hasValidReport: report.validReport };
    });
    return NextResponse.json({ employees, requests, records: safeRecords, enrollments, courses });
  } catch (error) {
    console.error('Error loading employee training summary:', error);
    return NextResponse.json({ error: 'Unable to load training summary' }, { status: 500 });
  }
}
