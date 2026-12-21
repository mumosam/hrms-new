// app/api/admin/departments/route.ts
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'

export async function GET() {
  try {
    const departments = await prisma.department.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } })
    const hodIds = departments.map(department => department.hodId).filter((id): id is string => Boolean(id))
    const hods = hodIds.length ? await prisma.user.findMany({ where: { id: { in: hodIds } }, select: { id: true, name: true, email: true } }) : []
    const hodMap = new Map(hods.map(hod => [hod.id, hod]))
    return NextResponse.json(departments.map(department => ({ ...department, hod: department.hodId ? hodMap.get(department.hodId) || null : null })))
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch departments' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const name = String(body.name || '').trim()
    const code = String(body.code || name).trim().toUpperCase().replace(/\s+/g, '-')
    if (!name) return NextResponse.json({ error: 'Department name is required.' }, { status: 400 })
    let hodUserId = body.hodUserId ? String(body.hodUserId) : ''
    if (!hodUserId && body.hodName && body.hodEmail) {
      const email = String(body.hodEmail).trim().toLowerCase()
      const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username: email.split('@')[0] }] } })
      if (existing) hodUserId = existing.id
      else {
        const employeeNumber = `HOD-${code}`
        const parts = String(body.hodName).trim().split(/\s+/)
        const employee = await prisma.employee.create({ data: { employeeNumber, firstName: parts[0] || 'HOD', lastName: parts.slice(1).join(' ') || 'Officer', fullName: String(body.hodName).trim(), email, gender: 'Not specified', dept: name, position: 'Head of Department', joinDate: new Date(), isActive: true } })
        const user = await prisma.user.create({ data: { username: email.split('@')[0], email, name: String(body.hodName).trim(), role: 'hod', dept: name, position: 'Head of Department', employeeId: employee.employeeNumber, passwordHash: await bcrypt.hash('ChangeMe@2026', 10), status: 'ACTIVE', isActive: true, isEmailVerified: true, isFirstLogin: true } })
        hodUserId = user.id
      }
    }
    const department = await prisma.department.upsert({
      where: { name },
      update: { code, isActive: true, ...(hodUserId ? { hodId: hodUserId } : {}) },
      create: { name, code, description: body.description || null, isActive: true, hodId: hodUserId || null },
    })
    if (hodUserId) {
      await prisma.user.update({ where: { id: hodUserId }, data: { role: 'hod', dept: name } })
      await prisma.departmentHODAssignment.create({ data: { departmentId: department.id, hodUserId, assignedBy: 'admin', isActive: true } })
    }
    return NextResponse.json(department, { status: 201 })
  } catch (error) {
    console.error('Error creating department:', error)
    return NextResponse.json({ error: 'Failed to create department' }, { status: 500 })
  }
}