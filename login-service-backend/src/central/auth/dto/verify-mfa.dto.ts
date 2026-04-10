import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class VerifyMfaDto {
  @ApiProperty({ description: '公司代碼', example: 'ACME' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ description: '使用者電子郵件', example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: '六位數 MFA 驗證碼', example: '123456', minLength: 6, maxLength: 6 })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  token: string;
}
