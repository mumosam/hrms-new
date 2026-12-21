const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function resetPassword() {
  const newPassword = 'Mumo@2026';
  const hashedPassword = await bcrypt.hash(newPassword, 10);
  
  const user = await prisma.user.update({
    where: { email: 'mumosamuel2018@gmail.com' },
    data: {
      passwordHash: hashedPassword,
      status: 'ACTIVE',
      isEmailVerified: true,
      isFirstLogin: false,
    }
  });
  
  console.log('✅ Password reset successfully!');
  console.log('📧 Email:', user.email);
  console.log('🔑 Status:', user.status);
  console.log('🔐 New Password:', newPassword);
  console.log('');
  console.log('You can now login with:');
  console.log('Email:', user.email);
  console.log('Password:', newPassword);
  
  await prisma.$disconnect();
}

resetPassword().catch(console.error);
