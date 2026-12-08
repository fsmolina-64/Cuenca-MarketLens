import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateResenaDto {
  @IsInt({ message: 'La calificación debe ser un número entero.' })
  @IsOptional()
  @Min(1, { message: 'La calificación debe estar entre 1 y 5.' })
  @Max(5, { message: 'La calificación debe estar entre 1 y 5.' })
  calificacion?: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  comentario?: string;
}
