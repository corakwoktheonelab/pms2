import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResendPasswordSetupLinkDto {
  @ApiProperty({
    example: '4fcefa4a-3da5-4cb6-9a72-2de2e9f1c449',
    description: '密碼設定流程使用的 token。',
  })
  @IsString()
  @IsNotEmpty()
  token: string;
}
