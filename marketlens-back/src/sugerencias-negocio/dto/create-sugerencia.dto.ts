import { IsDefined, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSugerenciaDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(160)
  nombre: string;

  @IsString()
  @IsNotEmpty({ message: 'Selecciona una categoría.' })
  categoriaId: string;

  @IsDefined({ message: 'La latitud es obligatoria.' })
  @IsLatitude({ message: 'La latitud debe ser un número entre -90 y 90.' })
  lat: number;

  @IsDefined({ message: 'La longitud es obligatoria.' })
  @IsLongitude({ message: 'La longitud debe ser un número entre -180 y 180.' })
  lng: number;
}
