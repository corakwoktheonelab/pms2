import { IsString, IsEmail, IsNotEmpty } from 'class-validator';

export class CentralLoginDto {
  @IsString()
  @IsNotEmpty()
  companyCode: string;

  @IsEmail()
  account: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
