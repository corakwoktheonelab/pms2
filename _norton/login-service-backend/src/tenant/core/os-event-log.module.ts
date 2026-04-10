/* os-event-log.module.ts */

import { Module } from '@nestjs/common';
import { OsEventLogController } from './controllers/os-event-log.controller';
import { OsEventLogService } from './service/os-event-log.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { SecurityModule } from '@/shared/security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [OsEventLogController],
  providers: [OsEventLogService, TenantPrismaService],
  exports: [OsEventLogService],
})
export class OsEventLogModule {}
