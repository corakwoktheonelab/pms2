import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ResendMfaDto {
  @ApiProperty({ example: 'GDC', description: '租戶或公司的代碼，例如 GDC。' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ example: 'admin@gdc.example', description: '要重新接收 MFA 驗證碼的電子郵件地址。' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
