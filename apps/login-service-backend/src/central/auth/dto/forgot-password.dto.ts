import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  companyCode: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;
}
