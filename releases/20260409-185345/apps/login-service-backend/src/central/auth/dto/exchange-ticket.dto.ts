import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ExchangeTicketDto {
  @ApiProperty({
    example: '9b4c8e20-09c2-4b59-85df-e0cc1cdce9d2',
    description: '由登入流程或已驗證的中央工作階段簽發的一次性服務票證。',
  })
  @IsString()
  @IsNotEmpty()
  ticket: string;

  @ApiProperty({
    example: 'cra-reporting',
    description: '要兌換服務工作階段的目標服務識別鍵。',
  })
  @IsString()
  @IsNotEmpty()
  serviceKey: string;
}
