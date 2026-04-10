

import * as nodemailer from 'nodemailer';

async function test() {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.verify();
  console.log('SMTP verified');
}

test().catch(console.error);


//   syscall: 'open',
  path: '/Users/corakwok/src/lims-multitenant-dockerized/pms-backend/dist/central/mailer/templates/mfa-otp.hbs'  