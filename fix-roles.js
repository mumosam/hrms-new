const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixAllRoles() {
  try {
    // Get all users
    const users = await prisma.user.findMany();
    console.log(`Found ${users.length} users\n`);
    
    let updatedCount = 0;
    
    for (const user of users) {
      const lowerRole = user.role?.toLowerCase();
      if (lowerRole && user.role !== lowerRole) {
        await prisma.user.update({
          where: { id: user.id },
          data: { 
            role: lowerRole,
            isIntern: lowerRole === 'intern'
          }
        });
        updatedCount++;
        console.log(`✅ Updated: ${user.email} | ${user.role} -> ${lowerRole}`);
      }
    }
    
    console.log(`\n📊 Summary: ${updatedCount} user(s) updated`);
    console.log('All roles are now lowercase!');
    
    // Show all users with their roles
    const allUsers = await prisma.user.findMany({
      select: { email: true, role: true, isIntern: true }
    });
    console.log('\n📋 Current users:');
    allUsers.forEach(u => {
      console.log(`   - ${u.email} | Role: ${u.role} | Intern: ${u.isIntern}`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

fixAllRoles();
