import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ description: '公司代碼', example: 'ACME', maxLength: 10 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ description: '使用者帳號（電子郵件）', example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  account: string;

  @ApiProperty({ description: '使用者密碼（明文）', example: 'P@ssw0rd!', minLength: 8 })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
