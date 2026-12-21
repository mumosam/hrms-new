const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    // Delete existing user
    await prisma.user.deleteMany({
      where: { email: 'mumosamuel2018@gmail.com' }
    });
    console.log('✅ Deleted existing user');

    // Generate token
    const token = 'act_' + Date.now() + '_' + Math.random().toString(36).substring(7);
    const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Create new user
    const user = await prisma.user.create({
      data: {
        username: 'samuel_' + Date.now(),
        email: 'mumosamuel2018@gmail.com',
        name: 'Samuel Muli',
        role: 'EMPLOYEE',
        dept: 'ICT',
        status: 'PENDING_ACTIVATION',
        activationToken: token,
        tokenExpiry: expiry,
        isActive: true,
        isFirstLogin: true,
        isEmailVerified: false,
        passwordHash: '',
      }
    });

    console.log('✅ User created successfully!');
    console.log('📧 Email:', user.email);
    console.log('👤 Name:', user.name);
    console.log('🔑 Status:', user.status);
    console.log('');
    console.log('🔗 Activation Link:');
    console.log('http://localhost:3000/activate-account?token=' + token);
    console.log('');
    console.log('📝 Copy this link and open in your browser to set your password');

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
