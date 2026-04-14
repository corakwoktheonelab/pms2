/*    rabbitmq.module.ts
    tenant-management-service/backend/src/mq/

    NestJS module for RabbitMQ integration, providing services for message queuing and processing related to tenant user provisioning.
    This module encapsulates the RabbitMQService for general messaging and the TenantUserProvisioningMqService for handling tenant user provisioning messages.
*/
import { Module } from '@nestjs/common';
import { RabbitMQService } from './rabbitmq.service';
import { TenantUserProvisioningMqService } from './tenant-user-provisioning-mq.service';
import { CentralMqMessageLogService } from './central-mq-message-log.service';

@Module({
  providers: [RabbitMQService, TenantUserProvisioningMqService, CentralMqMessageLogService],
  exports: [RabbitMQService, TenantUserProvisioningMqService, CentralMqMessageLogService],
})
export class RabbitMQModule {}
