const { PrismaClient } = require('@prisma/client');
const { sendActivationEmail } = require('./lib/emailService.cjs');
require('dotenv').config();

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

    // Create user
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

    console.log('\x1b[32m✅ User created successfully!\x1b[0m');
    console.log('\x1b[36m📧 Email:\x1b[0m', user.email);
    console.log('\x1b[36m👤 Name:\x1b[0m', user.name);
    console.log('\x1b[36m🔑 Status:\x1b[0m', user.status);
    console.log('');
    console.log('\x1b[33m🔗 Activation Link:\x1b[0m');
    console.log('\x1b[35mhttp://localhost:3000/activate-account?token=' + token + '\x1b[0m');
    console.log('');
    
    // Send activation email
    console.log('📨 Sending activation email...');
    const emailResult = await sendActivationEmail(user.email, user.name, token);
    
    if (emailResult.success) {
      console.log('\x1b[32m✅ Activation email sent! Check your inbox.\x1b[0m');
    } else {
      console.log('\x1b[31m❌ Failed to send email:\x1b[0m', emailResult.error);
      console.log('⚠️ You can still activate using the link above.');
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
