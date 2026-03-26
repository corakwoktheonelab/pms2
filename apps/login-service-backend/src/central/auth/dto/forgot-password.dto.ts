import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'GDC', description: 'Tenant company code for the target account' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'tenant.admin@gdc.example', description: 'Email that will receive the reset link' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
