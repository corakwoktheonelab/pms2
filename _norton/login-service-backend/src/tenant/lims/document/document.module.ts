/* document.module.ts */

import { Module } from '@nestjs/common';
import { DocumentController } from './controller/document.controller';
import { DocumentService } from './service/document.service';
import { TenantPrismaService } from '@/lib/prisma/tenant.prisma.service';
import { SecurityModule } from '@/shared/security/security.module';

@Module({
  imports: [SecurityModule],
  controllers: [DocumentController],
  providers: [DocumentService, TenantPrismaService],
  exports: [DocumentService],
})
export class DocumentModule {}
