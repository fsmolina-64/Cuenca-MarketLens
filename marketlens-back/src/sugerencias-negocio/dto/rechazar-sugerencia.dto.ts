import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class RechazarSugerenciaDto {
  @IsString()
  @IsNotEmpty({ message: 'Debes indicar el motivo del rechazo.' })
  @MaxLength(500)
  motivoRechazo: string;
}
