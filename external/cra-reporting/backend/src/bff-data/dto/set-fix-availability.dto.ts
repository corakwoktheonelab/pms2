import { IsISO8601 } from 'class-validator';

export class SetFixAvailabilityDto {
  @IsISO8601()
  fixAvailableAt!: string;
}
