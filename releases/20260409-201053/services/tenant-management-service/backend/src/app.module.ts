import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TenantModule } from './tenant/tenant.module';
import { ControlPlaneModule } from './control-plane/control-plane.module';
import { CentralAdminModule } from './central-admin/central-admin.module';

@Module({
  imports: [UsersModule, TenantModule, ControlPlaneModule, CentralAdminModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
