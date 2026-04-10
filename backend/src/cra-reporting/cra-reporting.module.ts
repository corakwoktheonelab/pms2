import { Module } from '@nestjs/common';
import { DataServiceClientModule } from '../data-service-client/data-service-client.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CraTeamRoleService } from './cra-team-role.service';
import { CraReportingController } from './cra-reporting.controller';
import { CraReportingService } from './cra-reporting.service';
import { ServiceSessionGuard } from './guards/service-session.guard';
import { TenantAccessService } from './tenant-access.service';

@Module({
  imports: [PrismaModule, DataServiceClientModule],
  controllers: [CraReportingController],
  providers: [
    CraReportingService,
    CraTeamRoleService,
    ServiceSessionGuard,
    TenantAccessService,
  ],
  exports: [
    CraReportingService,
    CraTeamRoleService,
    ServiceSessionGuard,
    TenantAccessService,
  ],
})
export class CraReportingModule {}
