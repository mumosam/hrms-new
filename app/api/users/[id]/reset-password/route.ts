import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import bcrypt from 'bcrypt'

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { newHash, resetBy } = await request.json()
    const { id } = await context.params
    
    await prisma.user.update({
      where: { id },
      data: { passwordHash: newHash, isFirstLogin: true, updatedAt: new Date() }
    })
    
    await prisma.passwordResetLog.create({
      data: {
        userId: id,
        resetBy,
        resetReason: 'Admin initiated password reset',
      }
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error resetting password:', error)
    return NextResponse.json({ error: 'Failed to reset password' }, { status: 500 })
  }
}