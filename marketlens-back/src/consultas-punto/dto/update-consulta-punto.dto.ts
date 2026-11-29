import { IsBoolean, IsDefined } from 'class-validator';

export class UpdateConsultaPuntoDto {
  @IsBoolean({ message: 'esFavorito debe ser un booleano.' })
  @IsDefined({ message: 'esFavorito es obligatorio.' })
  esFavorito: boolean;
}
