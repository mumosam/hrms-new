import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const updates = await request.json()
    const { id } = await context.params
    
    const user = await prisma.user.update({
      where: { id },
      data: { ...updates, updatedAt: new Date() }
    })
    
    const { passwordHash, ...userData } = user
    return NextResponse.json(userData)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}