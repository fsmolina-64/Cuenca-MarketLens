import { IsInt, IsLatitude, IsLongitude, IsPositive } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateConsultaPuntoDto {
  @IsLatitude({ message: 'La latitud debe ser un número entre -90 y 90.' })
  @Type(() => Number)
  lat: number;

  @IsLongitude({ message: 'La longitud debe ser un número entre -180 y 180.' })
  @Type(() => Number)
  lng: number;

  @IsInt({ message: 'radioMetros debe ser un número entero.' })
  @IsPositive({ message: 'radioMetros debe ser mayor a 0.' })
  @Type(() => Number)
  radioMetros: number;
}
