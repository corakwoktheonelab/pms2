import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyMfaDto {
  @ApiProperty({ example: 'GDC', description: '租戶或公司的代碼，例如 GDC。' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ example: 'admin@gdc.example', description: '正在進行 MFA 驗證的使用者信箱。' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '123456', minLength: 6, maxLength: 6, description: '六位數 MFA 驗證碼。' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  token: string;
}
