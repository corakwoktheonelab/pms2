import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ResendPasswordSetupLinkDto {
  @ApiProperty({ example: '<PASSWORD_SETUP_TOKEN>', description: 'Existing password setup token used to re-issue the email' })
  @IsString()
  @IsNotEmpty()
  token: string;
}
