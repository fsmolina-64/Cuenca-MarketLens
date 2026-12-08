import { IsArray, ArrayNotEmpty, IsString } from 'class-validator';

export class ReordenarFotosDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ordenIds: string[];
}
