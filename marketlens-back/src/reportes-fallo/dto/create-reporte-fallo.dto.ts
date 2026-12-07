import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { TipoFallo } from '@prisma/client';

export class CreateReporteFalloDto {
  @IsEnum(TipoFallo, { message: 'tipo debe ser ERROR_DATOS, FALLA_TECNICA, PROBLEMA_DISENO u OTRO.' })
  tipo: TipoFallo;

  @IsString()
  @IsNotEmpty({ message: 'La descripción es obligatoria.' })
  @MaxLength(1000)
  descripcion: string;
}
