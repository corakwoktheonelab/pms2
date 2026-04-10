import { Module } from '@nestjs/common';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { PrismaModule } from '../prisma/prisma.module';
import { StorageModule } from '../storage/storage.module';
import { TenantsModule } from '../tenants/tenants.module';
import { BomController } from './bom.controller';
import { BomService } from './bom.service';

@Module({
  imports: [PrismaModule, TenantsModule, StorageModule],
  controllers: [BomController],
  providers: [BomService, InternalServiceGuard],
  exports: [BomService],
})
export class BomModule {}
