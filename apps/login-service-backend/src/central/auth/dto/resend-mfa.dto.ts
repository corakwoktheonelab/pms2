import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ResendMfaDto {
  @ApiProperty({ example: 'GDC', description: 'Tenant company code used during sign-in' })
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @ApiProperty({ example: 'tenant.admin@gdc.example', description: 'Account email waiting for MFA verification' })
  @IsEmail()
  @IsNotEmpty()
  email: string;
}
