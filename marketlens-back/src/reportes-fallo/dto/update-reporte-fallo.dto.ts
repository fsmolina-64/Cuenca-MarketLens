import { IsEnum, IsOptional } from 'class-validator';
import { EstadoReporte } from '@prisma/client';

export class UpdateReporteFalloDto {
  @IsEnum(EstadoReporte, { message: 'estado debe ser PENDIENTE o RESUELTO.' })
  @IsOptional()
  estado?: EstadoReporte;
}
