import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min, IsPositive } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class QueryResenaDto {
  @IsString()
  @IsNotEmpty({ message: 'El negocio es obligatorio.' })
  negocioId: string;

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
