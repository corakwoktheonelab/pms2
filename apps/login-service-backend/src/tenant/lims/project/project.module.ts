/* project.module.ts */

import { Module } from '@nestjs/common';
import { ProjectController } from './controller/project.controller';
import { ProjectService } from './service/project.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { SecurityModule } from '@/shared/security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [ProjectController],
  providers: [ProjectService, TenantPrismaService],
  exports: [ProjectService],
})
export class ProjectModule {}
