import { Module } from '@nestjs/common';
import { CentralPrismaService } from './central.prisma.service';
import { TenantDbRoutingService } from './tenant-db-routing.service';

@Module({
  providers: [CentralPrismaService, TenantDbRoutingService],
  exports: [CentralPrismaService, TenantDbRoutingService],
})
export class CentralPrismaModule {}
