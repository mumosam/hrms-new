const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateExistingUsers() {
  // Update all users to ACTIVE status
  const result = await prisma.user.updateMany({
    where: {
      status: 'PENDING_ACTIVATION',
      // Don't update users without password (new users)
      passwordHash: { not: '' }
    },
    data: {
      status: 'ACTIVE',
      isEmailVerified: true,
      emailVerifiedAt: new Date(),
    }
  });
  
  console.log(`✅ Updated ${result.count} existing users to ACTIVE status`);
  
  // Show all active users
  const activeUsers = await prisma.user.findMany({
    where: { status: 'ACTIVE' },
    select: { email: true, name: true, status: true }
  });
  
  console.log('\n📋 Active users can now login:');
  activeUsers.forEach(u => console.log(`   - ${u.email} (${u.name})`));
  
  await prisma.$disconnect();
}

updateExistingUsers();
