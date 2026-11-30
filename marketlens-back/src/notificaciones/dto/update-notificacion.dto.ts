import { IsBoolean, IsOptional, IsString, IsNotEmpty } from 'class-validator';

export class UpdateNotificacionDto {
  @IsOptional()
  @IsBoolean()
  leido?: boolean;

  // Estos tres campos solo los puede aplicar un ADMIN (ver NotificacionService.update).
  // Si un usuario normal los envía, el service responde 400, no los ignora en silencio.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  mensaje?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  tipo?: string;

  @IsOptional()
  @IsString()
  negocioId?: string;
}
