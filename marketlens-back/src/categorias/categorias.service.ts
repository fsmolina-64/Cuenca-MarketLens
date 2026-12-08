import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

@Injectable()
export class CategoriaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AuditLogService,
  ) {}

  findAll(rol?: string) {
    const esAdmin = rol === Rol.ADMIN;
    return this.prisma.categoria.findMany({
      where: esAdmin ? undefined : { activo: true },
      select: {
        id: true,
        nombre: true,
        tipo: true,
        grupo: true,
        activo: true,
        _count: { select: { negocios: true } },
      },
      orderBy: { nombre: 'asc' },
    }).then((categorias) => categorias.map(({ _count, ...categoria }) => ({
      ...categoria,
      negociosAsignados: _count.negocios,
    })));
  }

  async create(dto: CreateCategoriaDto, usuarioId: string) {
    const existente = await this.prisma.categoria.findUnique({ where: { nombre: dto.nombre } });
    if (existente) {
      throw new BadRequestException(`Ya existe una categoría llamada "${dto.nombre}".`);
    }

    return this.prisma.$transaction(async (tx) => {
      const creada = await tx.categoria.create({
        data: {
          nombre: dto.nombre,
          tipo: dto.tipo,
          grupo: dto.grupo ?? null,
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.CREAR,
        entidad: 'Categoria',
        entidadId: creada.id,
        detalle: { nombre: creada.nombre, tipo: creada.tipo },
      });

      return { ...creada, negociosAsignados: 0 };
    });
  }

  async update(id: string, dto: UpdateCategoriaDto, usuarioId: string) {
    const existente = await this.prisma.categoria.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`La categoría con id "${id}" no existe.`);
    }

    if (dto.nombre !== undefined && dto.nombre !== existente.nombre) {
      const duplicada = await this.prisma.categoria.findUnique({ where: { nombre: dto.nombre } });
      if (duplicada) {
        throw new BadRequestException(`Ya existe una categoría llamada "${dto.nombre}".`);
      }
    }

    // Regla aprobada: no se puede cambiar `tipo` si la categoría ya tiene negocios
    // asignados, porque `Negocio` no tiene campo `tipo` propio — hereda el de su
    // categoría. Cambiarlo reclasificaría negocios existentes en silencio.
    if (dto.tipo !== undefined && dto.tipo !== existente.tipo) {
      const negociosAsignados = await this.prisma.negocio.count({ where: { categoriaId: id } });
      if (negociosAsignados > 0) {
        throw new BadRequestException(
          `No se puede cambiar el tipo: esta categoría tiene ${negociosAsignados} negocio(s) asignado(s). Reasigna o elimina esos negocios primero.`,
        );
      }
    }

    const data: Record<string, unknown> = {};
    const camposModificados: string[] = [];
    if (dto.nombre !== undefined) { data.nombre = dto.nombre; camposModificados.push('nombre'); }
    if (dto.tipo !== undefined) { data.tipo = dto.tipo; camposModificados.push('tipo'); }
    if (dto.grupo !== undefined) { data.grupo = dto.grupo ?? null; camposModificados.push('grupo'); }
    if (dto.activo !== undefined) { data.activo = dto.activo; camposModificados.push('activo'); }

    if (camposModificados.length === 0) {
      const negociosAsignados = await this.prisma.negocio.count({ where: { categoriaId: id } });
      return { ...existente, negociosAsignados };
    }

    return this.prisma.$transaction(async (tx) => {
      const actualizada = await tx.categoria.update({
        where: { id },
        data,
        include: { _count: { select: { negocios: true } } },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'Categoria',
        entidadId: id,
        detalle: { camposModificados },
      });

      const { _count, ...categoria } = actualizada;
      return { ...categoria, negociosAsignados: _count.negocios };
    });
  }

  async remove(id: string, usuarioId: string) {
    const existente = await this.prisma.categoria.findUnique({ where: { id } });
    if (!existente) {
      throw new NotFoundException(`La categoría con id "${id}" no existe.`);
    }

    // Regla aprobada (Opción A): FK Negocio.categoriaId es NOT NULL sin onDelete
    // configurado (Restrict por default) — bloquear antes con mensaje claro
    // en vez de dejar que Prisma lance un P2003 crudo.
    const negociosAsignados = await this.prisma.negocio.count({ where: { categoriaId: id } });
    if (negociosAsignados > 0) {
      throw new BadRequestException(
        `No se puede eliminar: esta categoría tiene ${negociosAsignados} negocio(s) asignado(s). Ocúltala en lugar de eliminarla, o reasigna esos negocios primero.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.categoria.delete({ where: { id } });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ELIMINAR,
        entidad: 'Categoria',
        entidadId: id,
        detalle: { nombre: existente.nombre },
      });
    });

    return { message: 'Categoría eliminada correctamente.' };
  }
}
