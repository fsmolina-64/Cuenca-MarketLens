import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EstadoReporte, TipoFallo } from '@prisma/client';

export class QueryReporteFalloDto {
  @IsEnum(EstadoReporte)
  @IsOptional()
  estado?: EstadoReporte;

  @IsEnum(TipoFallo)
  @IsOptional()
  tipo?: TipoFallo;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  page?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  limit?: string;
}
