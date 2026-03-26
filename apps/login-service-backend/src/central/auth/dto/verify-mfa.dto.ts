import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length } from 'class-validator';

export class VerifyMfaDto {
  @ApiProperty({ example: 'GDC', description: 'Tenant company code used during sign-in' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ example: 'tenant.admin@gdc.example', description: 'Account email waiting for MFA verification' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: '123456', description: '6-digit one-time verification code' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  token: string;
}
