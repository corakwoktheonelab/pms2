import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class SetPasswordByTokenDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  newPassword: string;
}

