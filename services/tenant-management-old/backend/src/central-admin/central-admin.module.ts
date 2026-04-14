import { Module } from '@nestjs/common';

import { ControlPlaneModule } from '../control-plane/control-plane.module';
import { PrismaModule } from '../prisma/prisma.module';
import { UsersModule } from '../users/users.module';
import { CentralAdminController } from './central-admin.controller';
import { CentralAdminGuard } from './central-admin.guard';
import { CentralAdminService } from './central-admin.service';

@Module({
  imports: [ControlPlaneModule, PrismaModule, UsersModule],
  controllers: [CentralAdminController],
  providers: [CentralAdminService, CentralAdminGuard],
})
export class CentralAdminModule {}
