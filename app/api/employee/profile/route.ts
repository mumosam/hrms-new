import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

async function findEmployee(employeeId: string | null, email: string | null) {
  if (employeeId) {
    const employee = await prisma.employee.findFirst({ where: { OR: [{ employeeNumber: employeeId }, { id: employeeId }] } });
    if (employee) return employee;
  }
  if (email) return prisma.employee.findUnique({ where: { email } });
  return null;
}

export async function GET(request: NextRequest) {
  try {
    const params = new URL(request.url).searchParams;
    const employee = await findEmployee(params.get('employeeId'), params.get('email'));
    if (!employee) return NextResponse.json({});
    const qualifications = await prisma.qualification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: 'asc' } });
    return NextResponse.json({ ...employee, qualifications });
  } catch (error) {
    console.error('Error fetching employee profile:', error);
    return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
  }
}

// Self service is limited to the fields shown in “Update your details”.
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const employee = await findEmployee(body.employeeId || null, body.email || null);
    if (!employee) return NextResponse.json({ error: 'Employee profile not found' }, { status: 404 });

    const stringFields = ['employeeNumber', 'payrollNumber', 'fullName', 'firstName', 'lastName', 'email', 'phone', 'nationalId', 'kraPin', 'gender', 'employmentType', 'dept', 'position', 'grade', 'bankName', 'bankAccount', 'nhifNo', 'nssfNo', 'shifNo', 'postalAddress', 'institution', 'course', 'yearOfStudy', 'directSupervisor', 'emergencyContactName', 'emergencyPhone', 'emergencyContactRelationship', 'emergencyContactAddress', 'bloodGroup', 'physicalAddress', 'address', 'maritalStatus', 'nationality', 'passportNumber', 'religion', 'disability', 'personalEmail', 'alternatePhone', 'region', 'dutyStation', 'workSchedule', 'supervisorName', 'bankBranch', 'bankAccountName', 'bankAccountNumber', 'bankMethod', 'nextOfKinName', 'nextOfKinRelationship', 'nextOfKinPhone'];
    const dateFields = ['dob', 'joinDate', 'contractEndDate', 'attachmentStartDate', 'attachmentEndDate', 'probationEndDate', 'confirmationDate'];
    const data: Record<string, any> = {};
    for (const field of stringFields) if (Object.prototype.hasOwnProperty.call(body, field)) data[field] = typeof body[field] === 'string' && body[field].trim() ? body[field].trim() : null;
    for (const field of dateFields) if (Object.prototype.hasOwnProperty.call(body, field)) data[field] = body[field] ? new Date(body[field]) : null;
    if (Object.prototype.hasOwnProperty.call(body, 'isActive')) data.isActive = Boolean(body.isActive);
    if (Object.prototype.hasOwnProperty.call(body, 'bankPrimary')) data.bankPrimary = Boolean(body.bankPrimary);
    if (data.fullName) {
      const names = data.fullName.split(/\s+/);
      data.firstName = names[0]; data.lastName = names.slice(1).join(' ');
    }
    if (data.bankAccountNumber !== undefined) data.bankAccount = data.bankAccountNumber;
    if (data.shifNo !== undefined) data.nhifNo = data.shifNo;
    if (!Object.keys(data).length && !Array.isArray(body.qualifications)) return NextResponse.json({ error: 'No profile details provided' }, { status: 400 });

    const updated = Object.keys(data).length ? await prisma.employee.update({ where: { id: employee.id }, data }) : employee;
    if (data.email || data.fullName || data.dept || data.position || data.gender) {
      const userData: Record<string, string | null> = {};
      if (data.email) userData.email = data.email;
      if (data.fullName) userData.name = data.fullName;
      if (data.dept) userData.dept = data.dept;
      if (data.position) userData.position = data.position;
      if (data.gender) userData.gender = data.gender;
      await prisma.user.updateMany({ where: { email: employee.email }, data: userData });
    }
    if (Array.isArray(body.qualifications)) {
      for (const item of body.qualifications) {
        const q = { type: item.type || null, institution: item.institution || null, award: item.award || null, fieldOfStudy: item.fieldOfStudy || null, year: item.year || null, verified: Boolean(item.verified) };
        if (item.id) await prisma.qualification.updateMany({ where: { id: item.id, employeeId: employee.id }, data: q });
        else await prisma.qualification.create({ data: { ...q, employeeId: employee.id } });
      }
    }
    return NextResponse.json({ success: true, employee: updated });
  } catch (error) {
    console.error('Error updating employee profile:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to update profile' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const employee = await findEmployee(body.employeeId || null, body.email || null);
    const editableFields = ['personalEmail', 'phone', 'alternatePhone', 'postalAddress', 'physicalAddress', 'maritalStatus', 'nextOfKinName', 'nextOfKinRelationship', 'nextOfKinPhone'];
    if (!employee || !editableFields.includes(body.field)) return NextResponse.json({ error: 'Profile field cannot be updated' }, { status: 400 });
    const value = typeof body.value === 'string' && body.value.trim() ? body.value.trim() : null;
    const updated = await prisma.employee.update({ where: { id: employee.id }, data: { [body.field]: value } });
    return NextResponse.json({ success: true, employee: updated });
  } catch (error) {
    console.error('Error patching employee profile:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
