import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class SetPasswordByTokenDto {
  @ApiProperty({ example: '<PASSWORD_SETUP_TOKEN>', description: 'One-time password setup or reset token' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ example: 'BetterPass#2026', description: 'New password that satisfies policy rules' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;
}
