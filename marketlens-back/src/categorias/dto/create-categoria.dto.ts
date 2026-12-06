import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { TipoNegocio } from '@prisma/client';

export class CreateCategoriaDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(80)
  nombre: string;

  @IsEnum(TipoNegocio, { message: 'tipo debe ser COMERCIO o SERVICIO.' })
  tipo: TipoNegocio;

  @IsString()
  @IsOptional()
  @MaxLength(80)
  grupo?: string;
}
