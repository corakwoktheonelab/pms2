/* 
 * update-mq-message-status.dto.ts
 * This file defines the UpdateMqMessageStatusDto class, which is used to validate and transform the request body for updating the status of an MQ message in the login service backend.
 * It includes an optional reason field for providing additional context when updating the message status.
 * The class uses decorators from class-validator for validation.
 */
import { IsOptional, IsString } from 'class-validator';

export class UpdateMqMessageStatusDto {
  @IsOptional()
  @IsString()
  reason?: string;
}