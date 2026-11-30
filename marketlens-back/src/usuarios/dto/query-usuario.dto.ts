import { IsEnum, IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { Rol } from '@prisma/client';

export class QueryUsuarioDto {
  @IsEnum(Rol, { message: `rol debe ser uno de: ${Object.values(Rol).join(', ')}.` })
  @IsOptional()
  rol?: Rol;

  @Transform(({ value }) => value === true || value === 'true')
  @IsOptional()
  activo?: boolean;

  @IsOptional()
  search?: string;

  @IsInt({ message: 'page debe ser un número entero.' })
  @IsPositive({ message: 'page debe ser mayor a 0.' })
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsInt({ message: 'limit debe ser un número entero.' })
  @IsPositive({ message: 'limit debe ser mayor a 0.' })
  @Max(50, { message: 'limit no puede exceder 50.' })
  @IsOptional()
  @Type(() => Number)
  limit?: number;
}
