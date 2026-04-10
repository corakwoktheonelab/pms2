import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { TenantPrismaModule } from '../../../lib/prisma/tenant.prisma.module';
import { CentralPrismaModule } from '../../../lib/prisma/central.prisma.module';
import { OsUserPrefsController } from './controllers/os-user-prefs.controller';
import { OsUserPrefsService } from './services/os-user-prefs.service';

@Module({
  imports: [AuthModule, TenantPrismaModule, CentralPrismaModule],
  controllers: [OsUserPrefsController],
  providers: [OsUserPrefsService],
  exports: [OsUserPrefsService],
})
export class OsUserPrefsModule {}
