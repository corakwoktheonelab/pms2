/* app.module.ts 
 * This file defines the main application module for the tenant management service.
 * It imports necessary modules such as 
 * AuthModule, UsersModule, TenantModule, ControlPlaneModule, CentralAdminModule, and RabbitMQModule. 
 * It also sets up the AppController and AppService as the main controller and provider for the 
 * application. 
 */
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { TenantModule } from './tenant/tenant.module';
import { ControlPlaneModule } from './control-plane/control-plane.module';
import { CentralAdminModule } from './central-admin/central-admin.module';
import { AuthModule } from './auth/auth.module';
import { RabbitMQModule } from './mq/rabbitmq.module';

@Module({
  imports: [AuthModule, UsersModule, TenantModule, ControlPlaneModule, CentralAdminModule, RabbitMQModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
