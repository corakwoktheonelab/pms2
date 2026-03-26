import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({ example: 'tenant.admin@gdc.example', description: 'Authenticated user email' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'GDC', description: 'Tenant company code for the authenticated user' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'TempPass#2026', description: 'Current password before rotation' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  currentPassword: string;

  @ApiProperty({ example: 'BetterPass#2026', description: 'New password that satisfies policy rules' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;
}
