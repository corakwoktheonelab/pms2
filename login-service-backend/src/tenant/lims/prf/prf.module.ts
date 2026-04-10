/* prf.module.ts */

import { Module } from '@nestjs/common';
import { PrfController } from './controller/prf.controller';
import { PrfService } from './service/prf.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { SecurityModule } from '@/shared/security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [PrfController],
  providers: [PrfService, TenantPrismaService],
  exports: [PrfService],
})
export class PrfModule {}
