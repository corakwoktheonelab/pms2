import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'GDC', description: 'Tenant company code used during sign-in' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'tenant.admin@gdc.example', description: 'Login email address' })
  @IsEmail()
  @IsNotEmpty()
  account: string;

  @ApiProperty({ example: 'TempPass#2026', description: 'Plain-text password submitted by user' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string; // ✅ 明文
}
