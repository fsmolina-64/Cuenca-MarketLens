import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Rol } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import cuid from 'cuid';
import { PrismaService } from '../prisma/prisma.service';
import { QueryUsuarioDto } from './dto/query-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateUsuarioDto, adminId: string) {
    const emailDuplicado = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });
    if (emailDuplicado) {
      throw new ConflictException(`El email "${dto.email}" ya está en uso.`);
    }

    const usernameDuplicado = await this.prisma.usuario.findUnique({
      where: { username: dto.username },
    });
    if (usernameDuplicado) {
      throw new ConflictException(`El username "${dto.username}" ya está en uso.`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const id = cuid();
    const rol = dto.rol ?? Rol.USUARIO;

    return this.prisma.$transaction(async (tx) => {
      const creado = await tx.usuario.create({
        data: {
          id,
          email: dto.email,
          username: dto.username,
          passwordHash,
          rol,
        },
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

      await this.auditLogService.registrar(tx, {
        adminId,
        accion: ACCION_AUDITORIA.CREAR,
        entidad: 'Usuario',
        entidadId: id,
        detalle: { email: dto.email, username: dto.username, rol },
      });

      return creado;
    });
  }

  async findAll(dto: QueryUsuarioDto) {
    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    const where: Prisma.UsuarioWhereInput = {};
    if (dto.rol) where.rol = dto.rol;
    if (dto.activo !== undefined && dto.activo !== null) where.activo = dto.activo;
    if (dto.search) {
      where.OR = [
        { email: { contains: dto.search, mode: 'insensitive' } },
        { username: { contains: dto.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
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
        skip: offset,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return { data, total, page, limit };
  }

  async findOne(id: string) {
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
      throw new NotFoundException(`El usuario con id "${id}" no existe.`);
    }
    return usuario;
  }

  async update(id: string, dto: UpdateUsuarioDto, usuarioId: string) {
    const existente = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`El usuario con id "${id}" no existe.`);
    }

    // Último admin: bloquear si este admin se desactiva o quita el rol siendo el único activo.
    const esAdmin = existente.rol === Rol.ADMIN;
    const seguiriaSiendoAdmin = dto.rol !== undefined ? dto.rol === Rol.ADMIN : esAdmin;
    const seguiraActivo = dto.activo !== undefined ? dto.activo : existente.activo;

    if (esAdmin && (!seguiriaSiendoAdmin || !seguiraActivo)) {
      const adminsActivos = await this.prisma.usuario.count({
        where: { rol: Rol.ADMIN, activo: true },
      });
      if (adminsActivos <= 1) {
        throw new BadRequestException(
          'No se puede desactivar o quitar el rol al último administrador activo.',
        );
      }
    }

    // Duplicados de email/username solo si cambian.
    if (dto.email && dto.email !== existente.email) {
      const dup = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
      if (dup) {
        throw new ConflictException(`El email "${dto.email}" ya está en uso.`);
      }
    }
    if (dto.username && dto.username !== existente.username) {
      const dup = await this.prisma.usuario.findUnique({ where: { username: dto.username } });
      if (dup) {
        throw new ConflictException(`El username "${dto.username}" ya está en uso.`);
      }
    }

    // Lista de campos realmente enviados, para el detalle del audit log.
    const camposModificados: string[] = [];
    if (dto.rol !== undefined) camposModificados.push('rol');
    if (dto.activo !== undefined) camposModificados.push('activo');
    if (dto.username !== undefined) camposModificados.push('username');
    if (dto.email !== undefined) camposModificados.push('email');
    if (dto.fotoPerfil !== undefined) camposModificados.push('fotoPerfil');

    if (camposModificados.length === 0) {
      // Nada que actualizar: no se toca la DB y no se audita un no-op.
      return this.findOne(id);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const resultado = await tx.usuario.update({
        where: { id },
        data: {
          ...(dto.rol !== undefined && { rol: dto.rol }),
          ...(dto.activo !== undefined && { activo: dto.activo }),
          ...(dto.username !== undefined && { username: dto.username }),
          ...(dto.email !== undefined && { email: dto.email }),
          ...(dto.fotoPerfil !== undefined && { fotoPerfil: dto.fotoPerfil }),
        },
        select: {
          id: true,
          email: true,
          username: true,
          rol: true,
          activo: true,
          fotoPerfil: true,
          updatedAt: true,
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'Usuario',
        entidadId: id,
        detalle: { camposModificados },
      });

      return resultado;
    });

    return updated;
  }

  async remove(id: string, usuarioId: string) {
    const existente = await this.prisma.usuario.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`El usuario con id "${id}" no existe.`);
    }

    // Último admin: bloquear si este admin activo es el único.
    if (existente.rol === Rol.ADMIN && existente.activo) {
      const adminsActivos = await this.prisma.usuario.count({
        where: { rol: Rol.ADMIN, activo: true },
      });
      if (adminsActivos <= 1) {
        throw new BadRequestException(
          'No se puede desactivar al último administrador activo.',
        );
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const resultado = await tx.usuario.update({
        where: { id },
        data: { activo: false },
        select: {
          id: true,
          email: true,
          activo: true,
          updatedAt: true,
        },
      });

      // No es 'eliminar': la fila sigue existiendo, solo queda inactiva (soft delete).
      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.DESACTIVAR,
        entidad: 'Usuario',
        entidadId: id,
        detalle: { email: existente.email },
      });

      return resultado;
    });

    return { message: 'Usuario desactivado correctamente.', usuario: updated };
  }

  async exportCSV() {
    const usuarios = await this.prisma.usuario.findMany({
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
      orderBy: { createdAt: 'desc' },
    });

    const records = usuarios.map((u) => ({
      id: u.id,
      email: u.email,
      username: u.username,
      rol: u.rol,
      activo: u.activo,
      fotoPerfil: u.fotoPerfil ?? '',
      createdAt: u.createdAt.toISOString(),
      updatedAt: u.updatedAt.toISOString(),
    }));

    return stringify(records, { header: true });
  }

  async importCSV(fileBuffer: Buffer, usuarioId: string) {
    const records: any[] = parse(fileBuffer, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    const loteId = cuid();

    const resultados: Array<{
      email: string | null;
      username: string | null;
      rol?: Rol;
      status: 'creado' | 'actualizado' | 'error';
      password?: string;
      error?: string;
    }> = [];

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const fila = i + 2; // +2: la fila 1 del CSV es el header
      const email = record.email?.trim();
      const username = record.username?.trim();
      const rol = (record.rol || 'USUARIO') as Rol;

      if (!email || !username) {
        resultados.push({
          email,
          username,
          status: 'error',
          error: 'email y username son obligatorios.',
        });
        continue;
      }

      try {
        const existente = await this.prisma.usuario.findUnique({ where: { email } });
        const passwordTemporal =
          Math.random().toString(36).slice(-10) + 'Aa1!';

        if (existente) {
          // Protección último admin: no quitar rol ADMIN al único admin activo.
          if (
            existente.rol === Rol.ADMIN &&
            existente.activo === true &&
            rol !== Rol.ADMIN
          ) {
            const adminsActivos = await this.prisma.usuario.count({
              where: { rol: Rol.ADMIN, activo: true },
            });
            if (adminsActivos <= 1) {
              resultados.push({
                email,
                username,
                rol,
                status: 'error',
                error: 'No se puede quitar el rol al último administrador activo.',
              });
              continue;
            }
          }

          await this.prisma.$transaction(async (tx) => {
            await tx.usuario.update({
              where: { id: existente.id },
              data: { username, rol },
            });

            await this.auditLogService.registrar(tx, {
              adminId: usuarioId,
              accion: ACCION_AUDITORIA.ACTUALIZAR,
              entidad: 'Usuario',
              entidadId: existente.id,
              detalle: { loteId, fila, email, camposModificados: ['username', 'rol'] },
            });
          });

          resultados.push({
            email,
            username,
            rol,
            status: 'actualizado',
            password: '(mantiene contraseña actual)',
          });
        } else {
          const passwordHash = await bcrypt.hash(passwordTemporal, 10);
          const nuevoId = cuid();

          await this.prisma.$transaction(async (tx) => {
            await tx.usuario.create({
              data: {
                id: nuevoId,
                email,
                username,
                passwordHash,
                rol,
              },
            });

            await this.auditLogService.registrar(tx, {
              adminId: usuarioId,
              accion: ACCION_AUDITORIA.CREAR,
              entidad: 'Usuario',
              entidadId: nuevoId,
              detalle: { loteId, fila, email, rol },
            });
          });

          resultados.push({
            email,
            username,
            rol,
            status: 'creado',
            password: passwordTemporal,
          });
        }
      } catch (err: any) {
        resultados.push({
          email,
          username,
          status: 'error',
          error: err.message || 'Error desconocido.',
        });
      }
    }

    return { total: resultados.length, resultados };
  }
}
