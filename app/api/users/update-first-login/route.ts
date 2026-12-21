import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { userId, isFirstLogin } = await request.json()
    
    await prisma.user.update({
      where: { id: userId },
      data: { isFirstLogin }
    })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating first login:', error)
    return NextResponse.json({ error: 'Failed to update first login' }, { status: 500 })
  }
}