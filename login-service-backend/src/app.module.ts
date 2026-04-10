/*
 * app.module.ts
 * pms-backend/src/
 *
 * Main application module
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CentralModule } from './central/central.module';
import { TenantModule } from './tenant/tenant.module';
import { ReportsModule } from './shared/reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'], 
    }),
    CentralModule,
    TenantModule,
    ReportsModule,  // ← add here (shared across system)
  ],
})
export class AppModule {}
