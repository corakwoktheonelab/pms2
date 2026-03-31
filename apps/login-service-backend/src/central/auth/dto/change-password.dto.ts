import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({ example: 'admin@gdc.example', description: '要變更密碼的使用者信箱。' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'GDC', maxLength: 10, description: '租戶或公司的代碼，例如 GDC。' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @ApiProperty({ example: 'OldPassword123!', description: '使用者目前的密碼。' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  currentPassword: string;

  @ApiProperty({ example: 'NewPassword123!', description: '使用者要更新成的新密碼。' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;
}
