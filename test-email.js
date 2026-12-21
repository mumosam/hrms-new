require('dotenv').config();
const nodemailer = require('nodemailer');

console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_APP_PASSWORD:', process.env.EMAIL_APP_PASSWORD ? 'Set' : 'Not set');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    console.log('Creating email transporter...');
    
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });
  }
  return transporter;
}

async function sendTestEmail() {
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"HRMS System" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: 'Test Email from HRMS',
      html: '<h1>Test Successful!</h1><p>Your email configuration is working.</p>',
    });
    console.log('Test email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Test email error:', error);
    return { success: false, error: error.message };
  }
}

sendTestEmail().then(r => console.log(r)).catch(console.error);
