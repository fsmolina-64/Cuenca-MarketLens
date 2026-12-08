import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { CreateSugerenciaDto } from './dto/create-sugerencia.dto';
import { RechazarSugerenciaDto } from './dto/rechazar-sugerencia.dto';
import { QuerySugerenciaDto } from './dto/query-sugerencia.dto';

interface SugerenciaConUsuarioYCategoria {
  id: string;
  usuarioId: string;
  nombre: string;
  categoriaId: string;
  lat: number;
  lng: number;
  estado: string;
  motivoRechazo: string | null;
  negocioCreadoId: string | null;
  createdAt: Date;
  updatedAt: Date;
  usuario: {
    id: string;
    username: string;
  } | null;
  categoria: {
    id: string;
    nombre: string;
    tipo: string;
  } | null;
}

@Injectable()
export class SugerenciasNegocioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateSugerenciaDto, usuarioId: string) {
    // La categoría debe existir y estar activa (mismos checks que NegocioService.create)
    const categoria = await this.prisma.categoria.findUnique({
      where: { id: dto.categoriaId },
    });
    if (!categoria) {
      throw new BadRequestException(
        `La categoría con id "${dto.categoriaId}" no existe.`,
      );
    }

    if (!categoria.activo) {
      throw new BadRequestException(
        `La categoría "${categoria.nombre}" está oculta y no admite nuevas sugerencias.`,
      );
    }

    const creada = await this.prisma.sugerenciaNegocio.create({
      data: {
        usuarioId,
        nombre: dto.nombre,
        categoriaId: dto.categoriaId,
        lat: dto.lat,
        lng: dto.lng,
        estado: 'PENDIENTE',
      },
      select: {
        id: true,
        nombre: true,
        categoriaId: true,
        lat: true,
        lng: true,
        estado: true,
        motivoRechazo: true,
        negocioCreadoId: true,
        createdAt: true,
        updatedAt: true,
        usuario: {
          select: { id: true, username: true },
        },
        categoria: {
          select: { id: true, nombre: true, tipo: true },
        },
      },
    });

    return creada;
  }

  async findAll(dto: QuerySugerenciaDto) {
    const condiciones: Record<string, unknown> = {};
    if (dto.estado) {
      condiciones.estado = dto.estado;
    }

    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.sugerenciaNegocio.findMany({
        where: condiciones,
        select: {
          id: true,
          nombre: true,
          categoriaId: true,
          lat: true,
          lng: true,
          estado: true,
          motivoRechazo: true,
          negocioCreadoId: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true },
          },
          categoria: {
            select: { id: true, nombre: true, tipo: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.sugerenciaNegocio.count({ where: condiciones }),
    ]);

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async rechazar(id: string, dto: RechazarSugerenciaDto, adminId: string) {
    const existente = await this.prisma.sugerenciaNegocio.findUnique({
      where: { id },
    });

    if (!existente) {
      throw new NotFoundException(`La sugerencia con id "${id}" no existe.`);
    }

    if (existente.estado !== 'PENDIENTE') {
      throw new BadRequestException('Esta sugerencia ya fue procesada.');
    }

    return this.prisma.$transaction(async (tx) => {
      const actualizada = await tx.sugerenciaNegocio.update({
        where: { id },
        data: {
          estado: 'RECHAZADA',
          motivoRechazo: dto.motivoRechazo,
        },
        select: {
          id: true,
          nombre: true,
          categoriaId: true,
          lat: true,
          lng: true,
          estado: true,
          motivoRechazo: true,
          negocioCreadoId: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true },
          },
          categoria: {
            select: { id: true, nombre: true, tipo: true },
          },
        },
      });

      await tx.notificacion.create({
        data: {
          usuarioId: existente.usuarioId,
          negocioId: null,
          mensaje: `Tu sugerencia de negocio "${existente.nombre}" fue rechazada: ${dto.motivoRechazo}`,
          tipo: 'sugerencia_rechazada',
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'SugerenciaNegocio',
        entidadId: id,
        detalle: { motivoRechazo: dto.motivoRechazo },
      });

      return actualizada;
    });
  }
}
