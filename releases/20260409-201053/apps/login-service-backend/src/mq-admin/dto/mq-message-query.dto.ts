/* 
 * mq-message-query.dto.ts
 * This file defines the MqMessageQueryDto class, which is used to validate and transform query parameters for fetching MQ messages in the login service backend.
 * It includes optional filters for tenant code, event name, source service, keyword, publish status, process status, and acknowledgment status, as well as pagination parameters (page and pageSize).
 * The class uses decorators from class-validator for validation and class-transformer for transformation.
 */
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

const PUBLISH_STATUSES = ['pending', 'publishing', 'published', 'failed', 'cancelled'] as const;
const PROCESS_STATUSES = ['pending', 'processing', 'succeeded', 'failed', 'ignored'] as const;
const ACK_STATUSES = ['pending', 'acked', 'nacked', 'requeued'] as const;

export class MqMessageQueryDto {
  @IsOptional()
  @IsString()
  tenantCode?: string;

  @IsOptional()
  @IsString()
  eventName?: string;

  @IsOptional()
  @IsString()
  sourceService?: string;

  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  @IsIn(PUBLISH_STATUSES as unknown as string[])
  publishStatus?: (typeof PUBLISH_STATUSES)[number];

  @IsOptional()
  @IsIn(PROCESS_STATUSES as unknown as string[])
  processStatus?: (typeof PROCESS_STATUSES)[number];

  @IsOptional()
  @IsIn(ACK_STATUSES as unknown as string[])
  ackStatus?: (typeof ACK_STATUSES)[number];

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 1))
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 20))
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}