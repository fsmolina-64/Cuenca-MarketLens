import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Rol } from '@prisma/client';

export class UpdateUsuarioDto {
  @IsEnum(Rol, { message: `rol debe ser uno de: ${Object.values(Rol).join(', ')}.` })
  @IsOptional()
  rol?: Rol;

  @IsBoolean({ message: 'activo debe ser un booleano.' })
  @IsOptional()
  activo?: boolean;

  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @IsOptional()
  username?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @IsOptional()
  fotoPerfil?: string;
}
