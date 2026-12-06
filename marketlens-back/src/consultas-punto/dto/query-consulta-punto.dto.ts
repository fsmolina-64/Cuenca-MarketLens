import { IsBoolean, IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class QueryConsultaPuntoDto {
  @Transform(({ value }) => value === true || value === 'true')
  @IsOptional()
  esFavorito?: boolean;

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
