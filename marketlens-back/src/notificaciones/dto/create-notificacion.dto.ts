import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateNotificacionDto {
  @IsString()
  @IsNotEmpty()
  usuarioId: string;

  @IsOptional()
  @IsString()
  negocioId?: string;

  @IsString()
  @IsNotEmpty()
  mensaje: string;

  @IsString()
  @IsNotEmpty()
  tipo: string;
}
