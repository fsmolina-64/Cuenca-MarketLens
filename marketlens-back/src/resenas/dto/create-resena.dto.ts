import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateResenaDto {
  @IsString()
  @IsNotEmpty({ message: 'El negocio es obligatorio.' })
  negocioId: string;

  @IsInt({ message: 'La calificación debe ser un número entero.' })
  @Min(1, { message: 'La calificación debe estar entre 1 y 5.' })
  @Max(5, { message: 'La calificación debe estar entre 1 y 5.' })
  calificacion: number;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  comentario?: string;
}
