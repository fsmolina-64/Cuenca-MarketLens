import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { CreateResenaDto } from './dto/create-resena.dto';
import { UpdateResenaDto } from './dto/update-resena.dto';
import { QueryResenaDto } from './dto/query-resena.dto';

interface ResenaConUsuario {
  id: string;
  calificacion: number;
  comentario: string | null;
  createdAt: Date;
  updatedAt: Date;
  usuario: {
    id: string;
    username: string;
    fotoPerfil: string | null;
  } | null;
}

@Injectable()
export class ResenaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(dto: QueryResenaDto, rol?: string) {
    const negocio = await this.prisma.negocio.findUnique({
      where: { id: dto.negocioId },
      select: { id: true, oculto: true },
    });

    if (!negocio) {
      throw new NotFoundException(`El negocio con id "${dto.negocioId}" no existe.`);
    }

    if (negocio.oculto && rol !== 'ADMIN') {
      throw new NotFoundException(`El negocio con id "${dto.negocioId}" no existe.`);
    }

    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.resena.findMany({
        where: { negocioId: dto.negocioId },
        select: {
          id: true,
          calificacion: true,
          comentario: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true, fotoPerfil: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.resena.count({ where: { negocioId: dto.negocioId } }),
    ]);

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findMine(negocioId: string, usuarioId: string, rol?: string) {
    const negocio = await this.prisma.negocio.findUnique({
      where: { id: negocioId },
      select: { id: true, oculto: true },
    });

    if (!negocio) {
      throw new NotFoundException(`El negocio con id "${negocioId}" no existe.`);
    }

    if (negocio.oculto && rol !== 'ADMIN') {
      throw new NotFoundException(`El negocio con id "${negocioId}" no existe.`);
    }

    const resena = await this.prisma.resena.findUnique({
      where: { usuarioId_negocioId: { usuarioId, negocioId } },
      select: {
        id: true,
        calificacion: true,
        comentario: true,
        createdAt: true,
        updatedAt: true,
        usuario: {
          select: { id: true, username: true, fotoPerfil: true },
        },
      },
    });

    if (!resena) {
      throw new NotFoundException('No has calificado este negocio todavía.');
    }

    return resena;
  }

  async create(dto: CreateResenaDto, usuarioId: string) {
    const negocio = await this.prisma.negocio.findUnique({
      where: { id: dto.negocioId },
    });

    if (!negocio) {
      throw new BadRequestException(`El negocio con id "${dto.negocioId}" no existe.`);
    }

    if (negocio.oculto) {
      throw new BadRequestException('No se puede calificar un negocio oculto.');
    }

    const existente = await this.prisma.resena.findUnique({
      where: { usuarioId_negocioId: { usuarioId, negocioId: dto.negocioId } },
    });

    if (existente) {
      throw new BadRequestException(
        'Ya calificaste este negocio. Edita tu reseña existente.',
      );
    }

    return this.prisma.resena.create({
      data: {
        usuarioId,
        negocioId: dto.negocioId,
        calificacion: dto.calificacion,
        comentario: dto.comentario?.trim() || null,
      },
      select: {
        id: true,
        calificacion: true,
        comentario: true,
        createdAt: true,
        updatedAt: true,
        usuario: {
          select: { id: true, username: true, fotoPerfil: true },
        },
      },
    });
  }

  async update(id: string, dto: UpdateResenaDto, usuarioId: string) {
    const resena = await this.prisma.resena.findUnique({
      where: { id },
      select: {
        id: true,
        calificacion: true,
        comentario: true,
        usuarioId: true,
      },
    });

    if (!resena) {
      throw new NotFoundException(`La reseña con id "${id}" no existe.`);
    }

    if (resena.usuarioId !== usuarioId) {
      throw new ForbiddenException('No puedes editar la reseña de otro usuario.');
    }

    const data: Record<string, unknown> = {};
    const camposModificados: string[] = [];

    if (dto.calificacion !== undefined) {
      data.calificacion = dto.calificacion;
      camposModificados.push('calificacion');
    }

    if (dto.comentario !== undefined) {
      data.comentario = dto.comentario?.trim() || null;
      camposModificados.push('comentario');
    }

    if (camposModificados.length === 0) {
      return resena;
    }

    return this.prisma.resena.update({
      where: { id },
      data,
      select: {
        id: true,
        calificacion: true,
        comentario: true,
        createdAt: true,
        updatedAt: true,
        usuario: {
          select: { id: true, username: true, fotoPerfil: true },
        },
      },
    });
  }

  async remove(id: string, usuarioId: string, rol?: string) {
    const resena = await this.prisma.resena.findUnique({
      where: { id },
      select: {
        id: true,
        usuarioId: true,
        negocioId: true,
      },
    });

    if (!resena) {
      throw new NotFoundException(`La reseña con id "${id}" no existe.`);
    }

    const esDueño = resena.usuarioId === usuarioId;
    const esAdmin = rol === 'ADMIN';

    if (!esDueño && !esAdmin) {
      throw new ForbiddenException('No puedes eliminar la reseña de otro usuario.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.resena.delete({ where: { id } });

      if (!esDueño && esAdmin) {
        await this.auditLogService.registrar(tx, {
          adminId: usuarioId,
          accion: ACCION_AUDITORIA.ELIMINAR,
          entidad: 'Resena',
          entidadId: id,
          detalle: { negocioId: resena.negocioId, usuarioAfectado: resena.usuarioId },
        });
      }
    });

    return { message: 'Reseña eliminada correctamente.' };
  }
}
