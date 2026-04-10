import { Module } from '@nestjs/common';
import { BomModule } from './bom/bom.module';
import { CraTeamModule } from './cra-team/cra-team.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { ReportingModule } from './reporting/reporting.module';
import { SecurityCasesModule } from './security-cases/security-cases.module';
import { TenantsModule } from './tenants/tenants.module';

@Module({
  imports: [
    PrismaModule,
    HealthModule,
    TenantsModule,
    CraTeamModule,
    ProductsModule,
    BomModule,
    SecurityCasesModule,
    ReportingModule,
  ],
})
export class AppModule {}
