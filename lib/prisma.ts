// lib/prisma.ts
import { PrismaClient } from '@/generated/prisma-client-v2'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// During development a hot reload can leave a PrismaClient generated from an
// older schema on globalThis. Reuse only clients from the currently imported
// generated client so newly added model delegates are available immediately.
export const prisma = globalForPrisma.prisma instanceof PrismaClient
  ? globalForPrisma.prisma
  : new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma
