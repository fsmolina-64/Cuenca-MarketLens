import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GeoService } from '../common/geo/geo.service';
import { generarId } from '../common/id/id.util';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { SupabaseStorageService } from '../common/supabase-storage/supabase-storage.service';
import { CreateNegocioDto } from './dto/create-negocio.dto';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { QueryNegocioDto } from './dto/query-negocio.dto';

interface NegocioRow {
  id: string;
  nombre: string;
  descripcion: string | null;
  direccion: string | null;
  oculto: boolean;
  fuente: string;
  creadoPorId: string;
  createdAt: Date;
  updatedAt: Date;
  lat: number | string;
  lng: number | string;
  categoria_id?: string;
  categoria_nombre?: string;
  categoria_tipo?: string;
  calificacion_promedio?: number | string;
  total_resenas?: number | string;
}

interface CategoriaNegocio {
  id: string;
  nombre: string;
  tipo: string;
}

@Injectable()
export class NegocioService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoService: GeoService,
    private readonly auditLogService: AuditLogService,
    private readonly storage: SupabaseStorageService,
  ) {}

  async create(dto: CreateNegocioDto, usuarioId: string) {
    // 1. La categoría debe existir.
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
        `La categoría "${categoria.nombre}" está oculta y no admite nuevos negocios.`,
      );
    }

    let sugerencia: { id: string; usuarioId: string; nombre: string; estado: string } | null = null;
    if (dto.sugerenciaId) {
      sugerencia = await this.prisma.sugerenciaNegocio.findUnique({
        where: { id: dto.sugerenciaId },
        select: { id: true, usuarioId: true, nombre: true, estado: true },
      });
      if (!sugerencia) {
        throw new BadRequestException(
          `La sugerencia con id "${dto.sugerenciaId}" no existe.`,
        );
      }
      if (sugerencia.estado !== 'PENDIENTE') {
        throw new BadRequestException('Esta sugerencia ya fue procesada.');
      }
    }

    // 2. Coordenadas válidas (lanza 400 si no).
    this.geoService.validarCoordenadas(dto.lat, dto.lng);

    // 3. INSERT único con geometría y RETURNING, más el registro de auditoría,
    //    en la misma transacción: si el audit log falla, el negocio tampoco se crea.
    const punto = this.geoService.puntoSql(dto.lat, dto.lng);
    const coords = this.geoService.seleccionarCoordenadas('ubicacion');
    const id = generarId();

    const sql = Prisma.sql`
      INSERT INTO "negocios" (
        "id", "nombre", "categoriaId", "descripcion", "telefono", "whatsapp", "facebook", "instagram", "sitioWeb", "ubicacion", "direccion", "creadoPorId", "updatedAt"
      )
      VALUES (
        ${id},
        ${dto.nombre},
        ${dto.categoriaId},
        ${dto.descripcion ?? null},
        ${dto.telefono ?? null},
        ${dto.whatsapp ?? null},
        ${dto.facebook ?? null},
        ${dto.instagram ?? null},
        ${dto.sitioWeb ?? null},
        ${punto},
        ${dto.direccion ?? null},
        ${usuarioId},
        now()
      )
      RETURNING
        "id", "nombre", "categoriaId", "descripcion", "telefono", "whatsapp", "facebook", "instagram", "sitioWeb", "direccion", "oculto", "fuente",
        "creadoPorId", "createdAt", "updatedAt",
        ${coords}
    `;

    const row = await this.prisma.$transaction(async (tx) => {
      const rows: any[] = await tx.$queryRaw(sql);
      const [insertado] = rows;
      if (!insertado) {
        throw new BadRequestException('No se pudo crear el negocio.');
      }

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.CREAR,
        entidad: 'Negocio',
        entidadId: insertado.id,
        detalle: { nombre: insertado.nombre, categoriaId: insertado.categoriaId, sugerenciaId: dto.sugerenciaId ?? null },
      });

      if (dto.sugerenciaId && sugerencia) {
        await tx.sugerenciaNegocio.update({
          where: { id: dto.sugerenciaId },
          data: { estado: 'APROBADA', negocioCreadoId: insertado.id },
        });
        await tx.notificacion.create({
          data: {
            usuarioId: sugerencia.usuarioId,
            negocioId: insertado.id,
            mensaje: `Tu sugerencia de negocio "${sugerencia.nombre}" fue aceptada y ya está publicada.`,
            tipo: 'sugerencia_aceptada',
          },
        });
      }

      return insertado;
    });

    return this.mapearNegocio(row, categoria);
  }

  async findAll(dto: QueryNegocioDto, rol: string) {
    // Validación cruzada de parámetros de proximidad.
    const tieneLat = dto.lat !== undefined && dto.lat !== null;
    const tieneLng = dto.lng !== undefined && dto.lng !== null;
    const tieneRadio = dto.radioMetros !== undefined && dto.radioMetros !== null;

    if (tieneLat || tieneLng || tieneRadio) {
      if (!tieneLat || !tieneLng || !tieneRadio) {
        throw new BadRequestException(
          'Si se envía lat, lng o radioMetros, los tres son obligatorios.',
        );
      }
      this.geoService.validarCoordenadas(dto.lat!, dto.lng!);
    }

    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    // Regla de negocio: un no-ADMIN nunca puede ver oculto=true,
    // sin importar lo que envíe en el query param. No es un default, es forzado.
    const esAdmin = rol === Rol.ADMIN;
    const ocultoEfectivo = esAdmin ? dto.oculto : false;

    const condiciones: Prisma.Sql[] = [];
    if (dto.categoriaId) {
      condiciones.push(Prisma.sql`n."categoriaId" = ${dto.categoriaId}`);
    }
    if (ocultoEfectivo !== undefined && ocultoEfectivo !== null) {
      condiciones.push(Prisma.sql`n."oculto" = ${ocultoEfectivo}`);
    }
    if (dto.fuente) {
      condiciones.push(Prisma.sql`n."fuente" = ${dto.fuente}`);
    }
    if (tieneLat && tieneLng && tieneRadio) {
      condiciones.push(
        Prisma.sql`ST_DWithin(
          n."ubicacion"::geography,
          ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326)::geography,
          ${dto.radioMetros}
        )`,
      );
    }

    const whereSql =
      condiciones.length > 0
        ? Prisma.sql`WHERE ${Prisma.join(condiciones, ' AND ')}`
        : Prisma.sql``;

    const coords = this.geoService.seleccionarCoordenadas('ubicacion', 'n');

    const orderBySql = tieneLat && tieneLng && tieneRadio
      ? Prisma.sql`ORDER BY ST_Distance(
          n."ubicacion"::geography,
          ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326)::geography
        ) ASC`
      : Prisma.sql`ORDER BY n."nombre" ASC`;

    const paginateSql = Prisma.sql`LIMIT ${limit} OFFSET ${offset}`;

    const dataSql = Prisma.sql`
      SELECT
        n."id", n."nombre", n."descripcion", n."direccion", n."oculto", n."fuente",
        n."creadoPorId", n."createdAt", n."updatedAt",
        ${coords},
        c."id" AS categoria_id, c."nombre" AS categoria_nombre, c."tipo" AS categoria_tipo,
        n."telefono", n."whatsapp", n."facebook", n."instagram", n."sitioWeb",
        r.calificacion_promedio, r.total_resenas
      FROM "negocios" n
      JOIN "categorias" c ON c."id" = n."categoriaId"
      LEFT JOIN (
        SELECT "negocioId", AVG("calificacion")::numeric(10,2) AS calificacion_promedio, COUNT(*) AS total_resenas
        FROM "resenas"
        GROUP BY "negocioId"
      ) r ON r."negocioId" = n."id"
      ${whereSql}
      ${orderBySql}
      ${paginateSql}
    `;

    const countSql = Prisma.sql`
      SELECT COUNT(*) AS total
      FROM "negocios" n
      JOIN "categorias" c ON c."id" = n."categoriaId"
      ${whereSql}
    `;

    const dataRows: any[] = await this.prisma.$queryRaw(dataSql);
    const countRows: any[] = await this.prisma.$queryRaw(countSql);

    const total = Number(countRows[0]?.total ?? 0);

    const negocios = dataRows.map((row) => this.mapearNegocio(row));
    const ids = negocios.map((negocio) => negocio.id);
    const todasLasFotos =
      ids.length > 0
        ? await this.prisma.negocioFoto.findMany({
            where: { negocioId: { in: ids } },
            select: { id: true, negocioId: true, url: true, orden: true },
            orderBy: [{ negocioId: 'asc' }, { orden: 'asc' }],
          })
        : [];
    const fotosPorNegocio = new Map<string, { id: string; url: string; orden: number }[]>();
    for (const foto of todasLasFotos) {
      const lista = fotosPorNegocio.get(foto.negocioId) ?? [];
      lista.push({ id: foto.id, url: foto.url, orden: foto.orden });
      fotosPorNegocio.set(foto.negocioId, lista);
    }

    return {
      data: negocios.map((negocio) => ({
        ...negocio,
        fotos: fotosPorNegocio.get(negocio.id) ?? [],
      })),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string, rol: string) {
    const row = await this.buscarNegocioRaw(id);
    if (!row) {
      throw new NotFoundException(`El negocio con id "${id}" no existe.`);
    }
    // Mismo mensaje que "no existe" a propósito: no revelamos a un no-ADMIN
    // que el registro existe pero está oculto.
    if (row.oculto && rol !== Rol.ADMIN) {
      throw new NotFoundException(`El negocio con id "${id}" no existe.`);
    }

    const fotos = await this.prisma.negocioFoto.findMany({
      where: { negocioId: id },
      select: { id: true, url: true, orden: true },
      orderBy: { orden: 'asc' },
    });

    return this.mapearNegocio(row, undefined, fotos);
  }

  async update(id: string, dto: UpdateNegocioDto, usuarioId: string) {
    // 1. El negocio debe existir.
    const existente = await this.buscarNegocioRaw(id);
    if (!existente) {
      throw new NotFoundException(`El negocio con id "${id}" no existe.`);
    }

    // 2. Si se cambia la categoría, que exista.
    if (dto.categoriaId !== undefined && dto.categoriaId !== existente.categoria_id) {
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
          `La categoría "${categoria.nombre}" está oculta y no admite nuevos negocios.`,
        );
      }
    }

    // 3. Si se toca la ubicación, deben venir lat y lng juntos y ser válidas.
    let punto: Prisma.Sql | undefined;
    if (dto.lat !== undefined || dto.lng !== undefined) {
      if (dto.lat === undefined || dto.lng === undefined) {
        throw new BadRequestException(
          'Para actualizar la ubicación se requieren lat y lng juntos.',
        );
      }
      this.geoService.validarCoordenadas(dto.lat, dto.lng);
      punto = this.geoService.puntoSql(dto.lat, dto.lng);
    }

    // 4. SET dinámico solo con los campos enviados, y lista paralela de
    //    nombres de columna para el detalle del audit log.
    const sets: Prisma.Sql[] = [];
    const camposModificados: string[] = [];
    const agregar = (columna: string, valor: unknown) => {
      sets.push(Prisma.sql`${Prisma.raw(`"${columna}"`)} = ${valor}`);
      camposModificados.push(columna);
    };
    if (dto.nombre !== undefined) agregar('nombre', dto.nombre);
    if (dto.categoriaId !== undefined) agregar('categoriaId', dto.categoriaId);
    if (dto.descripcion !== undefined) agregar('descripcion', dto.descripcion ?? null);
    if (dto.direccion !== undefined) agregar('direccion', dto.direccion ?? null);
    if (dto.telefono !== undefined) agregar('telefono', dto.telefono ?? null);
    if (dto.whatsapp !== undefined) agregar('whatsapp', dto.whatsapp ?? null);
    if (dto.facebook !== undefined) agregar('facebook', dto.facebook ?? null);
    if (dto.instagram !== undefined) agregar('instagram', dto.instagram ?? null);
    if (dto.sitioWeb !== undefined) agregar('sitioWeb', dto.sitioWeb ?? null);
    if (dto.oculto !== undefined) agregar('oculto', dto.oculto);
    if (punto) {
      sets.push(Prisma.sql`"ubicacion" = ${punto}`);
      camposModificados.push('ubicacion');
    }

    if (sets.length === 0) {
      // Nada que actualizar: no se toca la DB y no se audita un no-op.
      return this.findOne(id, Rol.ADMIN);
    }

    sets.push(Prisma.sql`"updatedAt" = now()`);

    const coords = this.geoService.seleccionarCoordenadas('ubicacion');
    const sql = Prisma.sql`
      UPDATE "negocios"
      SET ${Prisma.join(sets, ', ')}
      WHERE "id" = ${id}
      RETURNING
        "id", "nombre", "categoriaId", "descripcion", "telefono", "whatsapp", "facebook", "instagram", "sitioWeb", "direccion", "oculto", "fuente",
        "creadoPorId", "createdAt", "updatedAt",
        ${coords}
    `;

    const row = await this.prisma.$transaction(async (tx) => {
      const rows: any[] = await tx.$queryRaw(sql);
      const [actualizado] = rows;
      if (!actualizado) {
        throw new NotFoundException(`El negocio con id "${id}" no existe.`);
      }

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'Negocio',
        entidadId: id,
        detalle: { camposModificados },
      });

      return actualizado;
    });

    const categoriaIdFinal = dto.categoriaId ?? existente.categoria_id;
    const categoria = await this.prisma.categoria.findUnique({
      where: { id: categoriaIdFinal },
    });

    return this.mapearNegocio(row, {
      id: categoria?.id ?? '',
      nombre: categoria?.nombre ?? '',
      tipo: categoria?.tipo ?? '',
    });
  }

  async remove(id: string, usuarioId: string) {
    // La migración de cascada (FavoritoNegocio → Cascade, Notificacion → SetNull)
    // ya está aplicada, por lo que delete funciona sin violar claves foráneas.
    const existe = await this.prisma.negocio.findUnique({ where: { id } });
    if (!existe) {
      throw new NotFoundException(`El negocio con id "${id}" no existe.`);
    }

    // Borrar archivos reales de Supabase Storage antes de eliminar el negocio.
    // La cascada de Prisma solo borra las filas de la DB, nunca los archivos en Storage.
    const fotos = await this.prisma.negocioFoto.findMany({
      where: { negocioId: id },
      select: { storagePath: true },
    });
    await Promise.all(
      fotos.map((foto) => this.storage.eliminar(foto.storagePath)),
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.negocio.delete({ where: { id } });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ELIMINAR,
        entidad: 'Negocio',
        entidadId: id,
        detalle: { nombre: existe.nombre },
      });
    });

    return { message: 'Negocio eliminado correctamente.' };
  }

  /* ======================== privados ======================== */

  private async buscarNegocioRaw(id: string): Promise<NegocioRow | null> {
    const coords = this.geoService.seleccionarCoordenadas('ubicacion', 'n');
    const sql = Prisma.sql`
      SELECT
        n."id", n."nombre", n."descripcion", n."direccion", n."oculto", n."fuente",
        n."creadoPorId", n."createdAt", n."updatedAt",
        ${coords},
        c."id" AS categoria_id, c."nombre" AS categoria_nombre, c."tipo" AS categoria_tipo,
        n."telefono", n."whatsapp", n."facebook", n."instagram", n."sitioWeb",
        r.calificacion_promedio, r.total_resenas
      FROM "negocios" n
      JOIN "categorias" c ON c."id" = n."categoriaId"
      LEFT JOIN (
        SELECT "negocioId", AVG("calificacion")::numeric(10,2) AS calificacion_promedio, COUNT(*) AS total_resenas
        FROM "resenas"
        GROUP BY "negocioId"
      ) r ON r."negocioId" = n."id"
      WHERE n."id" = ${id}
    `;
    const rows: any[] = await this.prisma.$queryRaw(sql);
    return (rows[0] as NegocioRow | undefined) ?? null;
  }

  private mapearNegocio(
    row: any,
    categoria?: CategoriaNegocio,
    fotos?: { id: string; url: string; orden: number }[],
  ) {
    const cat = categoria ?? {
      id: row.categoria_id ?? row.categoriaId,
      nombre: row.categoria_nombre ?? '',
      tipo: row.categoria_tipo ?? '',
    };

    return {
      id: row.id,
      nombre: row.nombre,
      categoria: {
        id: cat.id,
        nombre: cat.nombre,
        tipo: cat.tipo,
      },
      descripcion: row.descripcion,
      telefono: row.telefono,
      whatsapp: row.whatsapp,
      facebook: row.facebook,
      instagram: row.instagram,
      sitioWeb: row.sitioWeb,
      lat: Number(row.lat),
      lng: Number(row.lng),
      direccion: row.direccion,
      oculto: row.oculto,
      fuente: row.fuente,
      creadoPorId: row.creadoPorId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      calificacionPromedio: row.calificacion_promedio
        ? Math.round(Number(row.calificacion_promedio) * 10) / 10
        : null,
      totalResenas: Number(row.total_resenas ?? 0),
      fotos: fotos ?? [],
    };
  }
}
