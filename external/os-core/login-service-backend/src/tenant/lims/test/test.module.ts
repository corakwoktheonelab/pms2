/* test.module.ts */

import { Module } from '@nestjs/common';
import { TestCaseController } from './controller/test-case.controller';
import { TestCaseService } from './service/test-case.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { SecurityModule } from '@/shared/security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [TestCaseController],
  providers: [TestCaseService, TenantPrismaService],
  exports: [TestCaseService],
})
export class TestModule {}
