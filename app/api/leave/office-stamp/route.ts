import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const rows = await prisma.hROfficeConfig.findMany({ where: { key: { in: ['leave_office_stamp', 'leave_office_signature', 'leave_office_signature_name', 'leave_hos_stamp'] } } });
    return NextResponse.json({ stamp: rows.find(x => x.key === 'leave_office_stamp')?.value || null, signature: rows.find(x => x.key === 'leave_office_signature')?.value || null, signatureName: rows.find(x => x.key === 'leave_office_signature_name')?.value || null, hosStamp: rows.find(x => x.key === 'leave_hos_stamp')?.value || null });
  } catch (error) { return NextResponse.json({ error: 'Unable to load office stamp' }, { status: 500 }); }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    for (const [field, key] of [['stamp', 'leave_office_stamp'], ['signature', 'leave_office_signature'], ['signatureName', 'leave_office_signature_name'], ['hosStamp', 'leave_hos_stamp']] as const) {
      if (Object.prototype.hasOwnProperty.call(body, field)) await prisma.hROfficeConfig.upsert({ where: { key }, create: { key, value: body[field] || null }, update: { value: body[field] || null } });
    }
    return NextResponse.json({ success: true });
  } catch (error) { return NextResponse.json({ error: 'Unable to save office stamp' }, { status: 500 }); }
}
