import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../../auth/auth.module';
import { CentralPrismaModule } from '../../../lib/prisma/central.prisma.module';
import { OsRegistryModule } from '../os-registry/os-registry.module';
import { ServiceMarketplaceAdminController } from './controllers/service-marketplace-admin.controller';
import { ServiceMarketplaceHealthController } from './controllers/service-marketplace-health.controller';
import { ServiceMarketplacePreflightService } from './services/service-marketplace-preflight.service';
import { ServiceMarketplaceService } from './services/service-marketplace.service';

@Module({
  imports: [ConfigModule, AuthModule, CentralPrismaModule, OsRegistryModule],
  controllers: [ServiceMarketplaceAdminController, ServiceMarketplaceHealthController],
  providers: [ServiceMarketplaceService, ServiceMarketplacePreflightService],
  exports: [ServiceMarketplaceService, ServiceMarketplacePreflightService],
})
export class ServiceMarketplaceModule {}
