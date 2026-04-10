import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class IssueTicketDto {
  @ApiPropertyOptional({
    example: 'cra-reporting',
    description: '可選。若提供，票證將限制只能由該服務鍵兌換。',
  })
  @IsOptional()
  @IsString()
  serviceKey?: string;
}
