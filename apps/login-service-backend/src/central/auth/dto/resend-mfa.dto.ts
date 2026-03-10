import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ResendMfaDto {
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;
}
