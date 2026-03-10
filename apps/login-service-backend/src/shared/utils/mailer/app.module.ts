
/*
 * app.module.ts
 * -------------------------------------------------------------
 * Mailer module configuration
 * -------------------------------------------------------------
*/
import { Module } from '@nestjs/common';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';

const templateDir =
  process.env.NODE_ENV === 'production'
    ? join(process.cwd(), 'dist/shared/utils/mailer/templates')
    : join(process.cwd(), 'src/shared/utils/mailer/templates');
   

@Module({
  imports: [
    MailerModule.forRoot({
      transport: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT, 10),
        secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      },
      defaults: {
        from: process.env.MAIL_FROM,
      },
   
      template: {
        dir: templateDir,
        adapter: new HandlebarsAdapter(),
        options: { strict: true },
      },
    }),
  ],
})
export class AppModule {}