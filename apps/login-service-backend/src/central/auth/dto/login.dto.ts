import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'GDC', maxLength: 10, description: '租戶或公司的代碼，例如 GDC。' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'admin@gdc.example', description: '使用者登入帳號，通常為電子郵件地址。' })
  @IsEmail()
  @IsNotEmpty()
  account: string;

  @ApiProperty({ example: 'Password123!', description: '使用者的登入密碼。' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;
}
