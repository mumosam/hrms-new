const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function setExistingUsersActive() {
  // Find users with password hash (existing users who can login)
  const usersWithPassword = await prisma.user.findMany({
    where: {
      passwordHash: { not: '' },
      status: 'PENDING_ACTIVATION'
    }
  });
  
  console.log(`Found ${usersWithPassword.length} existing users with passwords`);
  
  // Update them to ACTIVE status
  for (const user of usersWithPassword) {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        status: 'ACTIVE',
        isEmailVerified: true,
        emailVerifiedAt: new Date(),
      }
    });
    console.log(`✅ Activated: ${user.email}`);
  }
  
  // Show all active users
  const activeUsers = await prisma.user.findMany({
    where: { status: 'ACTIVE' },
    select: { email: true, name: true, status: true }
  });
  
  console.log('\n📋 Users who can now login:');
  activeUsers.forEach(u => console.log(`   - ${u.email}`));
  
  await prisma.$disconnect();
}

setExistingUsersActive();
