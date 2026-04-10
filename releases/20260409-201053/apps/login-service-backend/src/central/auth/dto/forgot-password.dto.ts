import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'GDC', maxLength: 10, description: '租戶或公司的代碼，例如 GDC。' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'admin@gdc.example', description: '要接收忘記密碼通知的電子郵件地址。' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
