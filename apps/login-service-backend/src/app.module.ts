/*
 * app.module.ts
 * pms-backend/src/
 *
 * Main application module
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { resolve } from 'path';
import { CentralModule } from './central/central.module';
import { TenantModule } from './tenant/tenant.module';
import { ReportsModule } from './shared/reports/reports.module';
import { RabbitMQModule } from "./shared/mq/rabbitmq.module";

const repoRootLocalEnvPath = resolve(process.cwd(), '../../.env.local');
const repoRootEnvPath = resolve(process.cwd(), '../../.env');

@Module({
  imports: [
    RabbitMQModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [repoRootLocalEnvPath, repoRootEnvPath],
    }),
    CentralModule,
    TenantModule,
    ReportsModule,  // ← add here (shared across system)
  ],
})
export class AppModule {}
