import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class SetPasswordByTokenDto {
  @ApiProperty({
    example: '4fcefa4a-3da5-4cb6-9a72-2de2e9f1c449',
    description: '密碼設定或重設流程中的 token。',
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ example: 'Password123!', description: '使用者要設定的新密碼。' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;
}
