import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueryAuditoriaDto } from './dto/query-auditoria.dto';

@Injectable()
export class AuditoriaService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(dto: QueryAuditoriaDto) {
    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    if (dto.fechaDesde && dto.fechaHasta && new Date(dto.fechaDesde) > new Date(dto.fechaHasta)) {
      throw new BadRequestException('fechaDesde no puede ser posterior a fechaHasta.');
    }

    const where: Prisma.AuditLogWhereInput = {};
    if (dto.entidad) where.entidad = dto.entidad;
    if (dto.entidadId) where.entidadId = dto.entidadId;
    if (dto.adminId) where.adminId = dto.adminId;
    if (dto.accion) where.accion = dto.accion;
    if (dto.fechaDesde || dto.fechaHasta) {
      where.fecha = {
        ...(dto.fechaDesde && { gte: new Date(dto.fechaDesde) }),
        ...(dto.fechaHasta && { lte: new Date(dto.fechaHasta) }),
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { fecha: 'desc' },
        skip: offset,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { data, total, page, limit };
  }
}
