import { IsObject } from 'class-validator';

export class SaveLaneDraftDto {
  @IsObject()
  fields!: Record<string, unknown>;
}
