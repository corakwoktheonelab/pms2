import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ControlPlaneModule } from '../control-plane/control-plane.module';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';

@Module({
  imports: [PrismaModule, ControlPlaneModule],
  controllers: [UsersController],
  providers: [UsersService, TenantAdminGuard],
  exports: [UsersService],
})
export class UsersModule {}
