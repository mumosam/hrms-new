const nodemailer = require('nodemailer');

// Load .env manually
require('dotenv').config();

console.log('Testing email configuration...');
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_HOST:', process.env.EMAIL_HOST);
console.log('EMAIL_PORT:', process.env.EMAIL_PORT);

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

async function sendEmail() {
  try {
    // Verify connection
    await transporter.verify();
    console.log('✅ SMTP connection successful!');
    
    // Send test email
    const info = await transporter.sendMail({
      from: `"HRMS System" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: 'HRMS Email Test',
      text: 'If you receive this, your email is configured correctly!',
      html: '<h1 style="color:#b828a0;">HRMS Email Test</h1><p>Your email configuration is working!</p>',
    });
    
    console.log('✅ Email sent! Message ID:', info.messageId);
    console.log('📧 Check your inbox at:', process.env.EMAIL_USER);
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

sendEmail();
