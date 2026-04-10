import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResendMfaDto {
  @ApiProperty({ description: '公司代碼', example: 'ACME' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ description: '使用者電子郵件', example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
