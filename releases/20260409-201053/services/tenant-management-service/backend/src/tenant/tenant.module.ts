import { Module } from '@nestjs/common';
import { TenantController } from './tenant.controller';
import { TenantService } from './tenant.service';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';

@Module({
  imports: [PrismaModule],
  controllers: [TenantController],
  providers: [TenantService, TenantAdminGuard],
  exports: [TenantService],
})
export class TenantModule {}
