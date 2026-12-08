import { IsEnum, IsOptional } from 'class-validator';
import { EstadoSugerencia } from '@prisma/client';
import { Type, Transform } from 'class-transformer';

export class QuerySugerenciaDto {
  @IsEnum(EstadoSugerencia)
  @IsOptional()
  estado?: EstadoSugerencia;

  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  limit?: number;
}
