import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Prisma, Rol, Usuario, PasswordResetToken } from '@prisma/client';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SupabaseStorageService } from '../common/supabase-storage/supabase-storage.service';
import { generarId } from '../common/id/id.util';
import { Multer } from 'multer';

const MIME_TO_EXT_AVATAR: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private jwt: JwtService,
    private storage: SupabaseStorageService,
  ) {}

  async register(dto: RegisterDto): Promise<{ id: string; email: string; username: string; rol: Rol }> {
    const existingEmail = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });
    if (existingEmail) {
      throw new ConflictException('El correo ya está registrado');
    }

    const existingUsername = await this.prisma.usuario.findUnique({
      where: { username: dto.username },
    });
    if (existingUsername) {
      throw new ConflictException('El nombre de usuario ya está en uso');
    }

    const saltRounds = Number(this.config.get<string>('BCRYPT_SALT_ROUNDS') ?? '10');
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    const usuario = await this.prisma.usuario.create({
      data: {
        email: dto.email,
        username: dto.username,
        passwordHash,
        rol: Rol.USUARIO,
      },
    });

    return {
      id: usuario.id,
      email: usuario.email,
      username: usuario.username,
      rol: usuario.rol,
    };
  }

  async validateUser(email: string, password: string): Promise<Usuario> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email },
    });
    if (!usuario) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (usuario.activo === false) {
      throw new ForbiddenException('Cuenta inhabilitada, contacte al administrador');
    }

    const passwordMatches = await bcrypt.compare(password, usuario.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return usuario;
  }

  private generarRespuestaAuth(usuario: Usuario) {
    const payload = { sub: usuario.id, rol: usuario.rol };
    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET')!,
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN')! as any,
    });

    return {
      accessToken,
      usuario: {
        id: usuario.id,
        email: usuario.email,
        username: usuario.username,
        rol: usuario.rol,
      },
    };
  }

  async login(dto: LoginDto) {
    const usuario = await this.validateUser(dto.email, dto.password);
    return this.generarRespuestaAuth(usuario);
  }

  async loginAdmin(dto: LoginDto) {
    const usuario = await this.validateUser(dto.email, dto.password);
    if (usuario.rol !== Rol.ADMIN) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.generarRespuestaAuth(usuario);
  }

  async getMe(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        rol: true,
        activo: true,
        fotoPerfil: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return usuario;
  }

  async updateMe(id: string, dto: UpdateMeDto) {
    // PASO 1 — Trae el registro actual del usuario, antes de construir nada.
    const usuarioActual = await this.prisma.usuario.findUnique({
      where: { id },
      select: { username: true, usernameUpdatedAt: true },
    });
    if (!usuarioActual) {
      throw new NotFoundException('El usuario no existe.');
    }

    // PASO 2 — Determina si el username REALMENTE cambia.
    const cambiaUsername = dto.username !== undefined
      && dto.username !== usuarioActual.username;

    // PASO 3 — Valida el cooldown ANTES de armar el objeto de actualización.
    if (cambiaUsername && usuarioActual.usernameUpdatedAt !== null) {
      const ahora = Date.now();
      const ultimoCambio = usuarioActual.usernameUpdatedAt.getTime();
      const horasRestantes = Math.ceil((48 * 60 * 60 * 1000 - (ahora - ultimoCambio)) / (60 * 60 * 1000));
      if (horasRestantes > 0) {
        const unidad = horasRestantes === 1 ? 'hora' : 'horas';
        throw new BadRequestException(
          `Debes esperar 48 horas entre cambios de nombre de usuario. Podrás cambiarlo de nuevo en ${horasRestantes} ${unidad}.`,
        );
      }
    }

    // PASO 4 — Construye el objeto data. username solo se agrega si cambiaUsername es true.
    const data: Prisma.UsuarioUpdateInput = {};
    if (cambiaUsername) {
      data.username = dto.username;
      data.usernameUpdatedAt = new Date();
    }
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.fotoPerfil !== undefined) data.fotoPerfil = dto.fotoPerfil;

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Debes enviar al menos un campo para actualizar');
    }

    const conflicts = await this.prisma.usuario.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(dto.email !== undefined ? [{ email: dto.email }] : []),
          ...(cambiaUsername ? [{ username: dto.username }] : []),
        ],
      },
      select: { email: true, username: true },
    });

    if (conflicts?.email === dto.email) {
      throw new ConflictException('El correo ya está registrado');
    }
    if (conflicts?.username === dto.username) {
      throw new ConflictException('El nombre de usuario ya está en uso');
    }

    try {
      return await this.prisma.usuario.update({
        where: { id },
        data,
        select: {
          id: true,
          email: true,
          username: true,
          rol: true,
          activo: true,
          fotoPerfil: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('El correo o nombre de usuario ya está en uso');
      }
      throw error;
    }
  }

  async subirAvatar(id: string, file: Multer.File) {
    const usuarioActual = await this.prisma.usuario.findUnique({
      where: { id },
      select: { fotoPerfil: true },
    });
    if (!usuarioActual) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const ext = MIME_TO_EXT_AVATAR[file.mimetype];
    if (!ext) {
      throw new BadRequestException('Debes subir una imagen jpg, png o webp de hasta 2MB.');
    }

    const storagePath = `usuarios/${id}/avatar-${generarId()}.${ext}`;
    let url: string;
    try {
      url = await this.storage.subir(storagePath, file.buffer, file.mimetype);
    } catch {
      throw new BadRequestException('No se pudo subir la foto de perfil. Intenta nuevamente.');
    }

    const actualizado = await this.prisma.usuario.update({
      where: { id },
      data: { fotoPerfil: url },
      select: {
        id: true,
        email: true,
        username: true,
        rol: true,
        activo: true,
        fotoPerfil: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Borrar el avatar anterior solo si era un archivo propio subido a Storage (best effort).
    const anterior = usuarioActual.fotoPerfil;
    if (anterior && anterior.includes('/negocio-fotos/usuarios/')) {
      const oldPath = anterior.slice(anterior.indexOf('/negocio-fotos/') + '/negocio-fotos/'.length);
      await this.storage.eliminar(oldPath).catch(() => undefined);
    }

    return actualizado;
  }

  async changePassword(id: string, dto: ChangePasswordDto): Promise<{ mensaje: string }> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: { passwordHash: true },
    });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const currentPasswordMatches = await bcrypt.compare(dto.currentPassword, usuario.passwordHash);
    if (!currentPasswordMatches) {
      throw new BadRequestException('La contraseña actual es incorrecta');
    }

    const saltRounds = Number(this.config.get<string>('BCRYPT_SALT_ROUNDS') ?? '10');
    const passwordHash = await bcrypt.hash(dto.newPassword, saltRounds);
    await this.prisma.usuario.update({
      where: { id },
      data: { passwordHash },
    });

    return { mensaje: 'Contraseña actualizada correctamente.' };
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ mensaje: string; token?: string }> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });

    if (usuario) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiraEn = new Date(Date.now() + 60 * 60 * 1000); // ahora + 1 hora

      await this.prisma.passwordResetToken.create({
        data: {
          usuarioId: usuario.id,
          token,
          expiraEn,
          usado: false,
        },
      });

      // TODO: enviar `token` por email cuando exista un servicio de correo.

      const mensaje =
        process.env.NODE_ENV !== 'production'
          ? `Si el correo existe, recibirás instrucciones para restablecer tu contraseña. Token (solo dev): ${token}`
          : 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.';

      return { mensaje, ...(process.env.NODE_ENV !== 'production' ? { token } : {}) };
    }

    return {
      mensaje: 'Si el correo existe, recibirás instrucciones para restablecer tu contraseña.',
    };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ mensaje: string }> {
    const passwordResetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token: dto.token },
    });

    if (!passwordResetToken) {
      throw new BadRequestException('Token inválido');
    }

    if (passwordResetToken.usado === true) {
      throw new BadRequestException('Token ya utilizado');
    }

    if (passwordResetToken.expiraEn < new Date()) {
      throw new BadRequestException('Token expirado');
    }

    const saltRounds = Number(this.config.get<string>('BCRYPT_SALT_ROUNDS') ?? '10');
    const passwordHash = await bcrypt.hash(dto.newPassword, saltRounds);

    await this.prisma.$transaction([
      this.prisma.usuario.update({
        where: { id: passwordResetToken.usuarioId },
        data: { passwordHash },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: passwordResetToken.id },
        data: { usado: true },
      }),
    ]);

    return { mensaje: 'Contraseña restablecida correctamente.' };
  }
}
