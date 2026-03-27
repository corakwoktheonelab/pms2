import { IsNotEmpty, IsString } from 'class-validator';

export class ExchangeTicketDto {
  @IsString()
  @IsNotEmpty()
  ticket!: string;
}
