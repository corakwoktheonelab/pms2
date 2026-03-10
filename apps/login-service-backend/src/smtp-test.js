import * as nodemailer from 'nodemailer';

(async () => {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: 'corakwok.ectest@gmail.com',
      pass: 'hkgrolwoxangaimc',
    },
  });

  try {
    await transporter.verify();
    console.log('SMTP verified');
  } catch (e) {
    console.error('SMTP failed:', e);
  }
})();
