import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @IsEmail()
  @IsNotEmpty()
  account: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string; // ✅ 明文
}
