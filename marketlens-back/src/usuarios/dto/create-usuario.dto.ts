import { IsEmail, IsString, MinLength, MaxLength, Matches, IsEnum, IsOptional } from 'class-validator';
import { Rol } from '@prisma/client';

export class CreateUsuarioDto {
  @IsEmail({}, { message: 'Ingresa un correo electrónico válido.' })
  email: string;

  @IsString()
  @MinLength(3, { message: 'El username debe tener al menos 3 caracteres.' })
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_]+$/, { message: 'El username solo admite letras, números y guion bajo.' })
  username: string;

  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' })
  password: string;

  @IsEnum(Rol, { message: 'rol debe ser ADMIN o USUARIO.' })
  @IsOptional()
  rol?: Rol;
}
