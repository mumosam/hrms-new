const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkUser() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'mumosamuel25@gmail.com' }
    });
    
    if (user) {
      console.log('📧 User found:', user.email);
      console.log('🔑 Role:', user.role);
      console.log('👤 Name:', user.name);
      console.log('📊 Status:', user.status);
      console.log('🎓 Is Intern:', user.isIntern);
    } else {
      console.log('❌ User not found');
    }
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUser();
