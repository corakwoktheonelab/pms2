import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaModule } from '../prisma/prisma.module';
import { TenantAdminGuard } from '../auth/tenant-admin.guard';
import { RabbitMQModule } from '../mq/rabbitmq.module';

@Module({
  imports: [PrismaModule, RabbitMQModule],
  controllers: [UsersController],
  providers: [UsersService, TenantAdminGuard],
  exports: [UsersService],
})
export class UsersModule {}
