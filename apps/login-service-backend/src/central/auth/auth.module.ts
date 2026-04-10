/*  
 * auth.module.ts
 * - Main module for authentication features, including password management, MFA, and account security.      
 * - It imports necessary services and controllers, configures JWT and Mailer modules, and provides authentication-related functionality to the application.
*/

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { join } from 'path';
import { PasswordService } from './services/password.service';
import { MfaService } from './services/mfa.service';
import { AccountSecurityService } from './services/account-security.service';
import { AuthService } from './services/auth.service';
import { AuthSessionService } from './services/auth-session.service';
import { MqOutboxPublisherService } from './services/mq-outbox-publisher.service';
import { ServiceTicketService } from './services/service-ticket.service';
import { AuthController } from './controllers/auth.controller';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { CentralPrismaModule } from '../../lib/prisma/central.prisma.module';
import { TenantPrismaModule } from '../../lib/prisma/tenant.prisma.module';
import { OsRegistryModule } from '../core/os-registry/os-registry.module';
import { RedisModule } from '../../shared/redis/redis.module';

@Module({
  imports: [
    ConfigModule,
    CentralPrismaModule,
    TenantPrismaModule,
    OsRegistryModule,
    RedisModule,
    // JWT Module configuration
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get('JWT_EXPIRES_IN') || '8h',
        },
      }),
      inject: [ConfigService],
    }),
    // Mailer Module configuration for MFA emails
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transport: {
          host: configService.get<string>('SMTP_HOST'),
          port: parseInt(configService.get<string>('SMTP_PORT', '587')),
          secure: false, // Use STARTTLS
          auth: {
            user: configService.get<string>('SMTP_USER'),
            pass: configService.get<string>('SMTP_PASS'),
          },
          // Force IPv4 to avoid IPv6 connection issues
          family: 4,
          tls: {
            ciphers: 'SSLv3',
            rejectUnauthorized: false,
          },
        },
        defaults: {
          from: configService.get<string>('MAIL_FROM', '"PMS2.0" <noreply@pms.local>'),
        },
        template: {
          dir: join(__dirname, '../../central/mailer/templates'),
          adapter: new HandlebarsAdapter(),
          options: {
            strict: true,
          },
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    PasswordService,
    MfaService,
    AccountSecurityService,
    AuthSessionService,
    MqOutboxPublisherService,
    ServiceTicketService,
    AuthService,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [
    JwtModule,
    PasswordService,
    MfaService,
    AccountSecurityService,
    AuthSessionService,
    MqOutboxPublisherService,
    ServiceTicketService,
    AuthService,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class AuthModule {}
