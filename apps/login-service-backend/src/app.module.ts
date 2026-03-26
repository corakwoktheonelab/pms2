/*
 * app.module.ts
 * pms-backend/src/
 *
 * Main application module
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { CentralModule } from './central/central.module';
import { TenantModule } from './tenant/tenant.module';
import { ReportsModule } from './shared/reports/reports.module';
import { RabbitMQModule } from "./shared/mq/rabbitmq.module";

const selectedEnvPath = String(
  process.env.DOTENV_CONFIG_PATH ?? process.env.OS_ENV_FILE ?? '',
).trim();
const resolvedSelectedEnvPath = selectedEnvPath ? resolve(process.cwd(), selectedEnvPath) : null;
const repoRootLocalEnvPath = resolve(process.cwd(), '../../.env.local');
const repoRootEnvPath = resolve(process.cwd(), '../../.env');
const envFilePath = [resolvedSelectedEnvPath, repoRootLocalEnvPath, repoRootEnvPath].filter(
  (path): path is string => Boolean(path && existsSync(path)),
);

@Module({
  imports: [
    RabbitMQModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath,
    }),
    CentralModule,
    TenantModule,
    ReportsModule,  // ← add here (shared across system)
  ],
})
export class AppModule {}
