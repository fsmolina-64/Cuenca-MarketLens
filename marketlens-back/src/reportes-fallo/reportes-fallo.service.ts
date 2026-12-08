import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { CreateReporteFalloDto } from './dto/create-reporte-fallo.dto';
import { UpdateReporteFalloDto } from './dto/update-reporte-fallo.dto';
import { QueryReporteFalloDto } from './dto/query-reporte-fallo.dto';

interface ReporteFalloConUsuario {
  id: string;
  usuarioId: string;
  tipo: string;
  descripcion: string;
  estado: string;
  createdAt: Date;
  updatedAt: Date;
  usuario: {
    id: string;
    username: string;
    rol: string;
  } | null;
}

@Injectable()
export class ReportesFalloService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async create(dto: CreateReporteFalloDto, usuarioId: string) {
    return this.prisma.$transaction(async (tx) => {
      const creada = await tx.reporteFallo.create({
        data: {
          usuarioId,
          tipo: dto.tipo,
          descripcion: dto.descripcion,
        },
        select: {
          id: true,
          tipo: true,
          descripcion: true,
          estado: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true, rol: true },
          },
        },
      });

      const admins = await tx.usuario.findMany({
        where: { rol: Rol.ADMIN, activo: true },
        select: { id: true },
      });
      if (admins.length > 0) {
        await tx.notificacion.createMany({
          data: admins.map((admin) => ({
            usuarioId: admin.id,
            mensaje: 'Nuevo reporte de fallo recibido.',
            tipo: 'REPORTE_FALLO',
          })),
        });
      }

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.CREAR,
        entidad: 'ReporteFallo',
        entidadId: creada.id,
        detalle: { tipo: creada.tipo, estado: creada.estado },
      });

      return creada;
    });
  }

  async findAll(dto: QueryReporteFalloDto, rol: string) {
    const esAdmin = rol === 'ADMIN';

    const condiciones: Record<string, unknown> = {};
    if (dto.estado) {
      condiciones.estado = dto.estado;
    }
    if (dto.tipo) {
      condiciones.tipo = dto.tipo;
    }
    if (!esAdmin) {
      // Un no-ADMIN solo ve sus propios reportes
      // El usuarioId se pasa por separado en findMine, pero findAll es para admin
      // Este método es principalmente para admin. Para usuario usa findMine.
    }

    const page = Math.max(Number(dto.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(dto.limit ?? 20), 1), 50);
    const offset = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.reporteFallo.findMany({
        where: condiciones,
        select: {
          id: true,
          tipo: true,
          descripcion: true,
          estado: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true, rol: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.reporteFallo.count({ where: condiciones }),
    ]);

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async updateEstado(id: string, dto: UpdateReporteFalloDto, usuarioId: string) {
    const existente = await this.prisma.reporteFallo.findUnique({
      where: { id },
    });

    if (!existente) {
      throw new NotFoundException(`El reporte con id "${id}" no existe.`);
    }

    if (dto.estado === existente.estado) {
      return existente;
    }

    return this.prisma.$transaction(async (tx) => {
      const actualizada = await tx.reporteFallo.update({
        where: { id },
        data: { estado: dto.estado },
        select: {
          id: true,
          tipo: true,
          descripcion: true,
          estado: true,
          createdAt: true,
          updatedAt: true,
          usuario: {
            select: { id: true, username: true, rol: true },
          },
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'ReporteFallo',
        entidadId: id,
        detalle: { estadoAnterior: existente.estado, estadoNuevo: dto.estado },
      });

      return actualizada;
    });
  }

  async remove(id: string, usuarioId: string) {
    const existente = await this.prisma.reporteFallo.findUnique({
      where: { id },
    });

    if (!existente) {
      throw new NotFoundException(`El reporte con id "${id}" no existe.`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.reporteFallo.delete({ where: { id } });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ELIMINAR,
        entidad: 'ReporteFallo',
        entidadId: id,
        detalle: { tipo: existente.tipo },
      });
    });

    return { message: 'Reporte eliminado correctamente.' };
  }
}
