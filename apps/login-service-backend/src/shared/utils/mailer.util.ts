/* mailer.util.ts */
/*  Utility to send emails using nodemailer
 */
import * as nodemailer from 'nodemailer';

export async function sendMail(to: string, subject: string, html: string) {


const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});


  try {
    await transporter.verify();
    console.log('SMTP verified');
  } catch (err) {
    console.error('SMTP verify failed:', err);
    throw err; // IMPORTANT
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'LIMS <noreply@lims.local>',
    to,
    subject,
    html,
  });
}

