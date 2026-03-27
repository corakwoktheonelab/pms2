import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CraReportingController } from './cra-reporting.controller';
import { CraReportingService } from './cra-reporting.service';
import { AdminGuard } from './guards/admin.guard';
import { ServiceSessionGuard } from './guards/service-session.guard';

@Module({
  imports: [PrismaModule],
  controllers: [CraReportingController],
  providers: [CraReportingService, ServiceSessionGuard, AdminGuard],
})
export class CraReportingModule {}
