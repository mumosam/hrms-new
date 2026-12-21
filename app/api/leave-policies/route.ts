import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-helper';
import { prisma } from '@/lib/prisma';
import { LEAVE_POLICIES } from '../../hr/leave/leaveData';

export async function GET(request: NextRequest) {
  // Public read - leave policies are available to all authenticated users
  const auth = await requireAuth();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const storedPolicies = await prisma.leavePolicy.findMany();
    const policies = storedPolicies.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .filter(policy => !type || policy.type.toLowerCase() === type.toLowerCase());

    const storedTypes = new Set(policies.map(policy => policy.type.toLowerCase()));
    const canonical = LEAVE_POLICIES.filter(policy => !storedTypes.has(policy.type.toLowerCase())).map(policy => ({ ...policy }));
    return NextResponse.json([...policies.map(policy => {
      const baseline = LEAVE_POLICIES.find(item => item.type.toLowerCase() === policy.type.toLowerCase());
      return {
        ...baseline,
        ...policy,
        ...(baseline ? { label: baseline.label, entitlement: baseline.entitlement, internEntitlement: baseline.internEntitlement, daysMode: baseline.daysMode, caseBased: baseline.caseBased, allocationLabel: baseline.allocationLabel } : {}),
        type: baseline?.type || policy.type,
      };
    }), ...canonical]);
  } catch (error) {
    console.error('Error fetching leave policies:', error);
    return NextResponse.json({ error: 'Failed to fetch leave policies' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!['admin', 'hr'].includes(String(auth.user?.role || '').toLowerCase())) return NextResponse.json({ error: 'Only HR or Admin can add leave policies.' }, { status: 403 });

  try {
    const body = await request.json();
    const { leaveType, daysPerYear, internEntitlement, requiresMedicalCertificate, requiresApprovalFrom, description } = body;

    if (!leaveType || daysPerYear === undefined) {
      return NextResponse.json(
        { error: 'leaveType and daysPerYear are required' },
        { status: 400 }
      );
    }

    const normalizedType = String(leaveType).trim().toLowerCase().replace(/\s+/g, '-');
    if (!normalizedType) return NextResponse.json({ error: 'Leave type name is required.' }, { status: 400 });
    const existingPolicies = await prisma.leavePolicy.findMany({ select: { type: true, label: true } });
    if (existingPolicies.some(policy => policy.type.toLowerCase() === normalizedType || policy.label.trim().toLowerCase() === String(leaveType).trim().toLowerCase())) {
      return NextResponse.json({ error: 'That leave type already exists. Choose a different name.' }, { status: 409 });
    }

    const policy = await prisma.leavePolicy.create({
      data: {
        type: normalizedType,
        label: String(leaveType).trim(),
        entitlement: Number(daysPerYear) || 0,
        internEntitlement: Number(internEntitlement) || 0,
        accrualRate: (Number(daysPerYear) || 0) / 12,
        maxCarryover: 0,
        color: '#b828a0',
        icon: 'ri-calendar-check-line',
        unpaidAllowed: Boolean(body.unpaidAllowed),
        requiresDocument: requiresMedicalCertificate || false,
        notes: [description, body.notes, requiresApprovalFrom ? `Approval: ${requiresApprovalFrom}` : '']
          .filter(Boolean)
          .join(' — ') || null
      }
    });

    return NextResponse.json(policy, { status: 201 });
  } catch (error) {
    console.error('Error creating leave policy:', error);
    return NextResponse.json({ error: 'Failed to create leave policy' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!['admin', 'hr'].includes(String(auth.user?.role || '').toLowerCase())) return NextResponse.json({ error: 'Only HR or Admin can edit leave policies.' }, { status: 403 });

  try {
    const body = await request.json();
    const { type, patch } = body ?? {};

    if (!type || typeof patch !== 'object' || Array.isArray(patch)) {
      return NextResponse.json(
        { error: 'type and patch (object) are required' },
        { status: 400 }
      );
    }

    const allowedFields = new Set([
      'label', 'entitlement', 'internEntitlement', 'accrualRate', 'maxCarryover', 'internMaxCarryover',
      'unpaidAllowed', 'notes', 'color', 'icon', 'requiresDocument', 'requiresReason', 'caseBased', 'daysMode',
    ]);
    const unknownFields = Object.keys(patch).filter(key => !allowedFields.has(key) && key !== 'type');
    if (unknownFields.length) return NextResponse.json({ error: `Unsupported leave policy field: ${unknownFields.join(', ')}` }, { status: 400 });

    const data: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'type') continue;
      if (['entitlement', 'internEntitlement', 'maxCarryover', 'internMaxCarryover'].includes(key)) {
        const number = value === null || value === '' ? null : Number(value);
        if (number !== null && (!Number.isInteger(number) || number < 0)) return NextResponse.json({ error: `${key} must be a non-negative whole number.` }, { status: 400 });
        data[key] = number;
      } else if (key === 'accrualRate') {
        const number = Number(value);
        if (!Number.isFinite(number) || number < 0) return NextResponse.json({ error: 'Accrual rate must be a non-negative number.' }, { status: 400 });
        data[key] = number;
      } else if (['unpaidAllowed', 'requiresDocument', 'requiresReason', 'caseBased'].includes(key)) {
        data[key] = Boolean(value);
      } else if (['label', 'color', 'icon', 'daysMode'].includes(key)) {
        data[key] = String(value ?? '').trim();
      } else if (key === 'notes') {
        data[key] = value === null ? null : String(value);
      }
    }

    // No-op guard: an empty patch must not overwrite the row.
    if (Object.keys(data).length === 0) {
      const policy = await prisma.leavePolicy.findUnique({
        where: { type: String(type).toLowerCase() },
      });
      return policy
        ? NextResponse.json(policy)
        : NextResponse.json({ error: 'Leave policy not found' }, { status: 404 });
    }

    const existingPolicy = await prisma.leavePolicy.findFirst({
      where: { type: { in: [String(type), String(type).toLowerCase()] } },
      orderBy: { createdAt: 'desc' },
    });
    if (!existingPolicy) return NextResponse.json({ error: 'Leave policy not found' }, { status: 404 });
    const policy = await prisma.leavePolicy.update({
      where: { id: existingPolicy.id },
      data,
    });

    return NextResponse.json(policy);
  } catch (error) {
    console.error('Error updating leave policy:', error);
    return NextResponse.json({ error: 'Failed to update leave policy', details: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  if (!['admin', 'hr'].includes(String(auth.user?.role || '').toLowerCase())) {
    return NextResponse.json({ error: 'Only HR or Admin can delete leave policies.' }, { status: 403 });
  }

  try {
    const { type } = await request.json();
    if (!type || typeof type !== 'string') return NextResponse.json({ error: 'Leave type is required.' }, { status: 400 });
    const policy = await prisma.leavePolicy.findFirst({
      where: { OR: [{ type }, { type: type.toLowerCase() }] },
    });
    if (!policy) return NextResponse.json({ error: 'Leave policy not found.' }, { status: 404 });

    await prisma.$transaction([
      prisma.leaveBalance.deleteMany({ where: { policyId: policy.id } }),
      prisma.leavePolicy.delete({ where: { id: policy.id } }),
    ]);
    return NextResponse.json({ success: true, type: policy.type });
  } catch (error) {
    console.error('Error deleting leave policy:', error);
    return NextResponse.json({ error: 'Failed to delete leave policy.' }, { status: 500 });
  }
}
