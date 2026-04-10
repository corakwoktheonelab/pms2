import { Module } from '@nestjs/common';
import { InternalServiceGuard } from '../common/internal-service.guard';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';

@Module({
  imports: [PrismaModule],
  controllers: [TenantsController],
  providers: [TenantsService, InternalServiceGuard],
  exports: [TenantsService],
})
export class TenantsModule {}
