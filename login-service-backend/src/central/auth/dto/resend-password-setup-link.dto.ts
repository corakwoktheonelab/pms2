import { IsNotEmpty, IsString } from 'class-validator';

export class ResendPasswordSetupLinkDto {
  @IsString()
  @IsNotEmpty()
  token: string;
}
