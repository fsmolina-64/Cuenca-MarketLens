import { IsDefined, IsLatitude, IsLongitude, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateNegocioDto {
  @IsString()
  nombre: string;

  @IsString()
  categoriaId: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsDefined({ message: 'La latitud es obligatoria.' })
  @IsLatitude({ message: 'La latitud debe ser un número entre -90 y 90.' })
  lat: number;

  @IsDefined({ message: 'La longitud es obligatoria.' })
  @IsLongitude({ message: 'La longitud debe ser un número entre -180 y 180.' })
  lng: number;

  @IsString()
  @IsOptional()
  direccion?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  telefono?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  whatsapp?: string;

  @IsUrl({}, { message: 'facebook debe ser una URL válida (ej. https://facebook.com/...).' })
  @IsOptional()
  @MaxLength(255)
  facebook?: string;

  @IsUrl({}, { message: 'instagram debe ser una URL válida (ej. https://instagram.com/...).' })
  @IsOptional()
  @MaxLength(255)
  instagram?: string;

  @IsUrl({}, { message: 'sitioWeb debe ser una URL válida (ej. https://...).' })
  @IsOptional()
  @MaxLength(255)
  sitioWeb?: string;

  @IsString()
  @IsOptional()
  sugerenciaId?: string;
}
