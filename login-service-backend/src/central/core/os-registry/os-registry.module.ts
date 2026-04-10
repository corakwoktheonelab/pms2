import { Module } from '@nestjs/common';
import { CentralPrismaModule } from '../../../lib/prisma/central.prisma.module';
import { OsRegistryService } from './services/os-registry.service';

@Module({
  imports: [CentralPrismaModule],
  providers: [OsRegistryService],
  exports: [OsRegistryService],
})
export class OsRegistryModule {}
