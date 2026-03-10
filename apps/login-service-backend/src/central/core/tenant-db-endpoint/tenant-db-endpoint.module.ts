import { Module } from '@nestjs/common';

import { CentralPrismaModule } from '@/lib/prisma/central.prisma.module';
import { AuthModule } from '@/central/auth/auth.module';
import { TenantDbEndpointController } from './controllers/tenant-db-endpoint.controller';
import { TenantDbEndpointService } from './services/tenant-db-endpoint.service';

@Module({
  imports: [CentralPrismaModule, AuthModule],
  controllers: [TenantDbEndpointController],
  providers: [TenantDbEndpointService],
  exports: [TenantDbEndpointService],
})
export class TenantDbEndpointModule {}
