# Contexto: creación de `Negocio` en MarketLens (backend real)

Documento generado desde el código fuente del repositorio. Contiene los archivos
completos (sin fragmentos) que intervienen en `POST /negocios`.

## Respuestas concretas

1. **¿Cómo espera `ubicacion` el backend?**
   No la recibe. El DTO recibe `lat` y `lng` planos (números) y el **service**
   arma el punto PostGIS con `GeoService.puntoSql()`:
   `ST_SetSRID(ST_MakePoint($lng, $lat), 4326)` — igual que en `zonas_limite`.
   `ST_MakePoint` recibe (X, Y) = (longitud, latitud), por eso van invertidos.

2. **`id`**: la columna es `TEXT NOT NULL` **sin default en la base**
   (`@default(cuid())` es de Prisma Client). El service lo genera en Node con
   `generarId()` (cuid). Cualquier INSERT por SQL crudo debe enviar su propio `id`.

3. **`updatedAt`**: `TIMESTAMP(3) NOT NULL` **sin default**. El INSERT del service
   escribe `now()` explícitamente. Un SQL crudo debe hacer lo mismo.

4. **`fuente`**: el DTO **no** acepta `fuente` y el `INSERT` del service **no**
   escribe esa columna. Por lo tanto, todo `POST /negocios` crea el negocio con
   `fuente = 'LEVANTAMIENTO'` (default de la DB). Para insertar `fuente = 'OSM'`
   hoy solo hay dos caminos:
   - SQL directo (bypasea DTO, service, audit log), o
   - agregar `fuente?: FuenteDato` al `CreateNegocioDto` y la columna al `INSERT`
     (recomendado: conserva validación + audit log).

5. **`oculto`**: tampoco lo escribe el service → default `false`.
   **`createdAt`**: default `CURRENT_TIMESTAMP` de la DB.

6. **Validaciones reales del service en `create`:**
   - `categoriaId` debe existir en `categorias`.
   - La categoría debe tener `activo = true`.
   - `lat`/`lng` deben ser números en rango (validación de `GeoService`).
   - `sugerenciaId` (opcional) debe existir y estar `PENDIENTE`.
   - **No** se valida que el punto esté dentro de `zonas_limite` (`puntoDentroDeZona`
     no se llama en `create`). Si el script debe restringirse a El Cebollar, hay
     que filtrar por `ST_Within` en el script/SQL.

7. **`creadoPorId`** es FK a `usuarios.id` y el audit log también referencia un
   usuario real (`adminId` FK). Un SQL directo necesita un `id` de usuario ADMIN
   existente; el endpoint exige JWT de ADMIN (`@Roles(Rol.ADMIN)`).

8. **`categorias.id`** también es cuid generado por Prisma (`TEXT`, sin default
   en DB). Para mapear OSM → categoría hay que leer los ids reales de la tabla.

## Endpoint

`POST /negocios` (solo ADMIN, requiere `Authorization: Bearer <token>`).

Body aceptado (`CreateNegocioDto`):

```json
{
  "nombre": "Panadería El Trigal",
  "categoriaId": "<id real de categorias>",
  "descripcion": "opcional",
  "lat": -2.8841,
  "lng": -79.0187,
  "direccion": "opcional",
  "telefono": "opcional (max 20)",
  "whatsapp": "opcional (max 20)",
  "facebook": "https://... (opcional, URL válida)",
  "instagram": "https://... (opcional, URL válida)",
  "sitioWeb": "https://... (opcional, URL válida)",
  "sugerenciaId": "opcional"
}
```

## Plantilla SQL directa equivalente (con WARNING)

```sql
-- WARNING: bypasea class-validator (CreateNegocioDto), NegocioService.create
-- y AuditLogService. Solo para carga masiva controlada.
INSERT INTO "negocios" (
  "id", "nombre", "categoriaId", "descripcion", "telefono", "whatsapp",
  "facebook", "instagram", "sitioWeb", "ubicacion", "direccion",
  "creadoPorId", "updatedAt", "fuente"
) VALUES (
  'cmxxxxxxxxxxxxxxxxxxxxxx',            -- cuid propio, la DB no lo genera
  'Panadería El Trigal',
  '<categoriaId real>',
  NULL,
  NULL, NULL, NULL, NULL, NULL,
  ST_SetSRID(ST_MakePoint(-79.0187, -2.8841), 4326),  -- (lng, lat)
  'Av. ...',
  '<creadoPorId: usuarios.id de un ADMIN>',
  now(),                                  -- updatedAt NO tiene default
  'OSM'::"FuenteDato"
);
```

Restricción opcional al polígono de El Cebollar:

```sql
WHERE ST_Within(
  ST_SetSRID(ST_MakePoint(lng, lat), 4326),
  (SELECT "geometria" FROM "zonas_limite" WHERE "nombre" = 'El Cebollar')
)
```

---

# Archivos completos

## `marketlens-back/src/negocios/negocios.controller.ts`

```ts
import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { NegocioService } from './negocios.service';
import { CreateNegocioDto } from './dto/create-negocio.dto';
import { UpdateNegocioDto } from './dto/update-negocio.dto';
import { QueryNegocioDto } from './dto/query-negocio.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('negocios')
export class NegocioController {
  constructor(private readonly negociosService: NegocioService) {}

  @Roles(Rol.ADMIN)
  @Post()
  create(@Body() dto: CreateNegocioDto, @Req() req: UsuarioRequest) {
    return this.negociosService.create(dto, req.user.id);
  }

  @Get()
  findAll(@Query() dto: QueryNegocioDto, @Req() req: UsuarioRequest) {
    return this.negociosService.findAll(dto, req.user.rol);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.negociosService.findOne(id, req.user.rol);
  }

  @Roles(Rol.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNegocioDto, @Req() req: UsuarioRequest) {
    return this.negociosService.update(id, dto, req.user.id);
  }

  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.negociosService.remove(id, req.user.id);
  }
}

```

## `marketlens-back/src/negocios/negocios.service.ts`

```ts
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

```

## `marketlens-back/src/negocios/dto/create-negocio.dto.ts`

```ts
import { IsDefined, IsLatitude, IsLongitude, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateNegocioDto {
  @IsString()
  nombre: string;

  @IsString()
  categoriaId: string;

  @IsString()
  @IsOptional()
  descripcion?: string;

  @IsDefined({ message: 'La latitud es obligatoria.' })
  @IsLatitude({ message: 'La latitud debe ser un número entre -90 y 90.' })
  lat: number;

  @IsDefined({ message: 'La longitud es obligatoria.' })
  @IsLongitude({ message: 'La longitud debe ser un número entre -180 y 180.' })
  lng: number;

  @IsString()
  @IsOptional()
  direccion?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  telefono?: string;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  whatsapp?: string;

  @IsUrl({}, { message: 'facebook debe ser una URL válida (ej. https://facebook.com/...).' })
  @IsOptional()
  @MaxLength(255)
  facebook?: string;

  @IsUrl({}, { message: 'instagram debe ser una URL válida (ej. https://instagram.com/...).' })
  @IsOptional()
  @MaxLength(255)
  instagram?: string;

  @IsUrl({}, { message: 'sitioWeb debe ser una URL válida (ej. https://...).' })
  @IsOptional()
  @MaxLength(255)
  sitioWeb?: string;

  @IsString()
  @IsOptional()
  sugerenciaId?: string;
}

```

## `marketlens-back/src/negocios/dto/update-negocio.dto.ts`

```ts
import { IsBoolean, IsOptional } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { CreateNegocioDto } from './create-negocio.dto';

export class UpdateNegocioDto extends PartialType(CreateNegocioDto) {
  @IsBoolean({ message: 'oculto debe ser un booleano.' })
  @IsOptional()
  oculto?: boolean;
}

```

## `marketlens-back/src/negocios/dto/query-negocio.dto.ts`

```ts
import { IsBoolean, IsEnum, IsInt, IsLatitude, IsLongitude, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { FuenteDato } from '@prisma/client';

export class QueryNegocioDto {
  @IsString()
  @IsOptional()
  categoriaId?: string;

  @IsBoolean({ message: 'oculto debe ser un booleano.' })
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  oculto?: boolean;

  @IsEnum(FuenteDato, { message: `fuente debe ser uno de: ${Object.values(FuenteDato).join(', ')}.` })
  @IsOptional()
  fuente?: FuenteDato;

  @IsLatitude({ message: 'La latitud debe ser un número entre -90 y 90.' })
  @IsOptional()
  @Type(() => Number)
  lat?: number;

  @IsLongitude({ message: 'La longitud debe ser un número entre -180 y 180.' })
  @IsOptional()
  @Type(() => Number)
  lng?: number;

  @IsInt({ message: 'radioMetros debe ser un número entero.' })
  @IsPositive({ message: 'radioMetros debe ser mayor a 0.' })
  @IsOptional()
  @Type(() => Number)
  radioMetros?: number;

  @IsInt({ message: 'page debe ser un número entero.' })
  @IsPositive({ message: 'page debe ser mayor a 0.' })
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number;

  @IsInt({ message: 'limit debe ser un número entero.' })
  @IsPositive({ message: 'limit debe ser mayor a 0.' })
  @Max(50, { message: 'limit no puede exceder 50.' })
  @IsOptional()
  @Type(() => Number)
  limit?: number;
}

```

## `marketlens-back/src/negocios/negocios.module.ts`

```ts
import { Module } from '@nestjs/common';
import { NegocioController } from './negocios.controller';
import { NegocioService } from './negocios.service';
import { GeoModule } from '../common/geo/geo.module';
import { AuditLogModule } from '../common/audit/audit-log.module';
import { SupabaseStorageModule } from '../common/supabase-storage/supabase-storage.module';

@Module({
  imports: [GeoModule, AuditLogModule, SupabaseStorageModule],
  controllers: [NegocioController],
  providers: [NegocioService],
  exports: [NegocioService],
})
export class NegocioModule {}

```

## `marketlens-back/src/common/geo/geo.service.ts`

```ts
import { Injectable, BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

// PrismaService se inyecta solo para este método — el resto de GeoService
// es lógica pura sin DB.

const LAT_MIN = -90;
const LAT_MAX = 90;
const LNG_MIN = -180;
const LNG_MAX = 180;

export interface SectorUsadoPerfil {
  id: string;
  codigoInec: string | null;
  poblacionTotal: number | null;
  fraccionDentroDelRadio: number;
  poblacionEstimada: number | null;
}

export interface PerfilDemografico {
  radioMetros: number;
  poblacionEstimada: number;
  sectoresConDato: number;
  sectoresSinDato: number;
  coberturaFraccion: number;
  sectoresUsados: SectorUsadoPerfil[];
}

@Injectable()
export class GeoService {
  constructor(private readonly prisma: PrismaService) {}
  /**
   * Lanza 400 si lat/lng no son números válidos o están fuera de rango.
   */
  validarCoordenadas(lat: number, lng: number): void {
    if (typeof lat !== 'number' || Number.isNaN(lat) || lat < LAT_MIN || lat > LAT_MAX) {
      throw new BadRequestException(
        `Latitud inválida: ${lat}. Debe ser un número entre ${LAT_MIN} y ${LAT_MAX}.`,
      );
    }
    if (typeof lng !== 'number' || Number.isNaN(lng) || lng < LNG_MIN || lng > LNG_MAX) {
      throw new BadRequestException(
        `Longitud inválida: ${lng}. Debe ser un número entre ${LNG_MIN} y ${LNG_MAX}.`,
      );
    }
  }

  /**
   * Fragmento para ESCRIBIR un punto PostGIS.
   * PostGIS: ST_MakePoint(x, y) = ST_MakePoint(longitud, latitud) — orden invertido al habitual.
   */
  puntoSql(lat: number, lng: number): Prisma.Sql {
    this.validarCoordenadas(lat, lng);
    return Prisma.sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)`;
  }

  /**
   * Fragmento para LEER lat/lng desde una columna geometry(Point).
   * ST_X = longitud, ST_Y = latitud.
   * `columna` y `aliasTabla` son valores fijos del código (nunca input de usuario) —
   * se insertan como identificador SQL crudo, no como parámetro.
   * Sin aliasTabla: para usar en RETURNING (ahí no hay alias de tabla disponible).
   * Con aliasTabla: para usar en SELECT ... FROM ... alias.
   */
  seleccionarCoordenadas(columna = 'ubicacion', aliasTabla?: string): Prisma.Sql {
    const prefijo = aliasTabla ? `${aliasTabla}.` : '';
    return Prisma.raw(`ST_Y(${prefijo}${columna}) AS lat, ST_X(${prefijo}${columna}) AS lng`);
  }

  /**
   * Verifica si un punto está dentro de algún polígono de zonas_limite.
   * No lanza excepción — cada servicio que la use decide el mensaje de error de su dominio.
   */
  async puntoDentroDeZona(lat: number, lng: number): Promise<boolean> {
    this.validarCoordenadas(lat, lng);
    const sql = Prisma.sql`
      SELECT COUNT(*) AS total
      FROM "zonas_limite"
      WHERE ST_Within(
        ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326),
        "geometria"
      )
    `;
    const rows: any[] = await this.prisma.$queryRaw(sql);
    return Number(rows[0]?.total ?? 0) > 0;
  }

  /**
   * Perfil demográfico del entorno de un punto, por interpolación areal
   * contra sectores_censales (INEC 2022): para cada sector que intersecta
   * el buffer de radioMetros alrededor del punto, se asume densidad
   * poblacional uniforme dentro del sector y se prorratea la población
   * según la fracción de área del sector cubierta por el buffer.
   *
   * No lanza error si ningún sector intersecta: devuelve poblacionEstimada=0
   * y sectoresUsados=[] (el consumidor decide cómo mostrarlo).
   */
  async calcularPerfilDemografico(params: {
    lat: number;
    lng: number;
    radioMetros: number;
  }): Promise<PerfilDemografico> {
    const { lat, lng, radioMetros } = params;

    // 1. Área total del buffer en m² (geography = unidades reales, no grados).
    //    Se calcula aparte porque la necesitamos aunque no intersecte ningún sector.
    const areaBufferSql = Prisma.sql`
      SELECT ST_Area(
        ST_Buffer(
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radioMetros}
        )
      ) AS "areaBuffer"
    `;
    const bufferRows: any[] = await this.prisma.$queryRaw(areaBufferSql);
    const areaBuffer = Number(bufferRows[0]?.areaBuffer ?? 0);

    // 2. Sectores que intersectan el buffer, con el área de intersección.
    //    La intersección se calcula en geometry (mismo SRID 4326 que el buffer
    //    convertido a geometry); el área de esa intersección se mide en
    //    geography para obtener m² reales, no grados².
    const sectoresSql = Prisma.sql`
      WITH buffer AS (
        SELECT ST_Buffer(
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radioMetros}
        )::geometry AS geom
      )
      SELECT
        sc."id",
        sc."codigoInec",
        sc."poblacionTotal",
        ST_Area(sc."geometria"::geography) AS "areaSector",
        ST_Area(ST_Intersection(sc."geometria", buffer."geom")::geography) AS "areaInterseccion"
      FROM "sectores_censales" sc, buffer
      WHERE ST_Intersects(sc."geometria", buffer."geom")
      ORDER BY sc."codigoInec" ASC NULLS LAST
    `;
    const rows: any[] = await this.prisma.$queryRaw(sectoresSql);

    let poblacionEstimada = 0;
    let sectoresConDato = 0;
    let sectoresSinDato = 0;
    let areaCubierta = 0;

    const sectoresUsados: SectorUsadoPerfil[] = rows.map((row) => {
      const areaSector = Number(row.areaSector);
      const areaInterseccion = Number(row.areaInterseccion);
      const fraccion = areaSector > 0 ? areaInterseccion / areaSector : 0;
      areaCubierta += areaInterseccion;

      const poblacionTotal =
        row.poblacionTotal === null ? null : Number(row.poblacionTotal);
      let poblacionEstimadaSector: number | null = null;

      if (poblacionTotal !== null) {
        poblacionEstimadaSector = poblacionTotal * fraccion;
        poblacionEstimada += poblacionEstimadaSector;
        sectoresConDato++;
      } else {
        sectoresSinDato++;
      }

      return {
        id: row.id,
        codigoInec: row.codigoInec,
        poblacionTotal,
        fraccionDentroDelRadio: Number(fraccion.toFixed(4)),
        poblacionEstimada:
          poblacionEstimadaSector === null
            ? null
            : Number(poblacionEstimadaSector.toFixed(2)),
      };
    });

    const coberturaFraccion = areaBuffer > 0 ? areaCubierta / areaBuffer : 0;

    return {
      radioMetros,
      poblacionEstimada: Number(poblacionEstimada.toFixed(2)),
      sectoresConDato,
      sectoresSinDato,
      coberturaFraccion: Number(coberturaFraccion.toFixed(4)),
      sectoresUsados,
    };
  }
}

```

## `marketlens-back/src/common/id/id.util.ts`

```ts
import cuid from 'cuid';

/**
 * Genera un id con el mismo formato que usa Prisma Client para los campos
 * @default(cuid()). Necesario solo al insertar por $queryRaw/$executeRaw,
 * porque ese default lo genera el cliente de Prisma, no la base de datos,
 * y $queryRaw lo evita por completo.
 */
export function generarId(): string {
  return cuid();
}

```

## `marketlens-back/prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Rol {
  ADMIN
  USUARIO
}

enum TipoNegocio {
  COMERCIO
  SERVICIO
}

enum FuenteDato {
  LEVANTAMIENTO
  OSM
}

enum TipoFallo {
  ERROR_DATOS
  FALLA_TECNICA
  PROBLEMA_DISENO
  OTRO
}

enum EstadoReporte {
  PENDIENTE
  RESUELTO
}

enum EstadoSugerencia {
  PENDIENTE
  APROBADA
  RECHAZADA
}

// ------------------------------------------------------------------
// USUARIOS
// ------------------------------------------------------------------

model Usuario {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  username     String   @unique
  usernameUpdatedAt DateTime?
  fotoPerfil   String?
  rol          Rol      @default(USUARIO)
  activo       Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  consultas        ConsultaPunto[]
  favoritosNegocio FavoritoNegocio[]
  notificaciones   Notificacion[]
  negociosCreados  Negocio[]            @relation("NegociosCreadosPor")
  auditorias       AuditLog[]           @relation("AccionesAdmin")
  resetTokens      PasswordResetToken[]
  resenas          Resena[]
  reportesFallo    ReporteFallo[]
  sugerencias      SugerenciaNegocio[]

  @@map("usuarios")
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  usuarioId String
  usuario   Usuario  @relation(fields: [usuarioId], references: [id])
  token     String   @unique
  expiraEn  DateTime
  usado     Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([usuarioId])
  @@map("password_reset_tokens")
}

// ------------------------------------------------------------------
// NEGOCIOS
// ------------------------------------------------------------------

model Categoria {
  id     String      @id @default(cuid())
  nombre String      @unique
  tipo   TipoNegocio
  grupo  String?
  activo Boolean     @default(true)

  negocios Negocio[]
  sugerencias SugerenciaNegocio[]

  @@map("categorias")
}

model Negocio {
  id          String      @id @default(cuid())
  nombre      String
  categoriaId String
  categoria   Categoria   @relation(fields: [categoriaId], references: [id])
  descripcion String?
  // PostGIS — Prisma 6 no modela geometría de forma nativa (ver nota en el chat).
  // Esta columna queda invisible para Prisma Client: todo acceso va por $queryRaw/$executeRaw.
  ubicacion   Unsupported("geometry(Point, 4326)")
  direccion   String?
  telefono    String?
  whatsapp    String?
  facebook    String?
  instagram   String?
  sitioWeb    String?
  oculto      Boolean     @default(false)
  fuente      FuenteDato  @default(LEVANTAMIENTO)
  creadoPorId String
  creadoPor   Usuario     @relation("NegociosCreadosPor", fields: [creadoPorId], references: [id])
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  fotos          NegocioFoto[]
  favoritos      FavoritoNegocio[]
  notificaciones Notificacion[]
  resenas        Resena[]
  sugerenciaOrigen SugerenciaNegocio?

  @@index([categoriaId])
  @@map("negocios")
}

model NegocioFoto {
  id        String  @id @default(cuid())
  negocioId String
  negocio   Negocio @relation(fields: [negocioId], references: [id], onDelete: Cascade)
  url       String
  storagePath String
  orden     Int     @default(0)

  @@index([negocioId])
  @@map("negocio_fotos")
}

model FavoritoNegocio {
  id        String   @id @default(cuid())
  usuarioId String
  usuario   Usuario  @relation(fields: [usuarioId], references: [id])
  negocioId String
  negocio   Negocio  @relation(fields: [negocioId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@unique([usuarioId, negocioId])
  @@map("favoritos_negocio")
}

// ------------------------------------------------------------------
// CONSULTAS DE PUNTO (mapa / historial / comparar)
// ------------------------------------------------------------------

model ConsultaPunto {
  id         String   @id @default(cuid())
  usuarioId  String
  usuario    Usuario  @relation(fields: [usuarioId], references: [id])
  // PostGIS — mismo caso que Negocio.ubicacion: Unsupported, acceso solo por raw SQL.
  ubicacion  Unsupported("geometry(Point, 4326)")
  resultado  Json // snapshot: perfil demográfico + negocios cercanos + brechas calculadas
  esFavorito Boolean  @default(false)
  fecha      DateTime @default(now())

  @@index([usuarioId, fecha])
  @@map("consultas_punto")
}

// ------------------------------------------------------------------
// DATOS GEOGRÁFICOS ESTÁTICOS (importados, sin CRUD de usuario)
// ------------------------------------------------------------------

model SectorCensal {
  id             String  @id @default(cuid())
  codigoInec     String? @unique
  // PostGIS — Unsupported, igual que las anteriores.
  geometria      Unsupported("geometry(Polygon, 4326)")
  poblacionTotal Int?
  edadPromedio   Float?
  // Variables del INEC aún sin confirmar (ver [PENDIENTE] en el artículo IEEE).
  // Evita tener que migrar otra vez cuando se definan.
  atributosExtra Json?

  @@map("sectores_censales")
}

model ZonaLimite {
  id        String @id @default(cuid())
  nombre    String @unique // ej. "El Cebollar + buffer"
  geometria Unsupported("geometry(Polygon, 4326)")

  @@map("zonas_limite")
}

// ------------------------------------------------------------------
// ADMIN
// ------------------------------------------------------------------

model AuditLog {
  id        String   @id @default(cuid())
  adminId   String
  admin     Usuario  @relation("AccionesAdmin", fields: [adminId], references: [id])
  accion    String
  entidad   String
  entidadId String
  detalle   Json?
  fecha     DateTime @default(now())

  @@index([fecha])
  @@map("audit_log")
}

model Notificacion {
  id        String   @id @default(cuid())
  usuarioId String
  usuario   Usuario  @relation(fields: [usuarioId], references: [id])
  negocioId String?
  negocio   Negocio? @relation(fields: [negocioId], references: [id], onDelete: SetNull)
  mensaje   String
  tipo      String
  leido     Boolean  @default(false)
  fecha     DateTime @default(now())

  @@index([usuarioId, leido])
  @@map("notificaciones")
}
model ReporteFallo {
  id          String        @id @default(cuid())
  usuarioId   String
  usuario     Usuario       @relation(fields: [usuarioId], references: [id])
  tipo        TipoFallo
  descripcion String
  estado      EstadoReporte @default(PENDIENTE)
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  @@index([estado])
  @@map("reportes_fallo")
}

model SugerenciaNegocio {
  id              String           @id @default(cuid())
  usuarioId       String
  usuario         Usuario          @relation(fields: [usuarioId], references: [id])
  nombre          String
  categoriaId     String
  categoria       Categoria        @relation(fields: [categoriaId], references: [id])
  lat             Float
  lng             Float
  estado          EstadoSugerencia @default(PENDIENTE)
  motivoRechazo   String?
  negocioCreadoId String?          @unique
  negocioCreado   Negocio?         @relation(fields: [negocioCreadoId], references: [id])
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  @@index([estado])
  @@map("sugerencias_negocio")
}
model Resena {
  id        String   @id @default(cuid())
  usuarioId String
  negocioId String
  calificacion Int
  comentario String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  usuario Usuario @relation(fields: [usuarioId], references: [id])
  negocio Negocio @relation(fields: [negocioId], references: [id], onDelete: Cascade)

  @@unique([usuarioId, negocioId])
  @@index([negocioId])
  @@map("resenas")
}


```

## `marketlens-back/prisma/migrations/20261126232858_add_negocio_fuente/migration.sql`

```sql
-- CreateEnum
CREATE TYPE "FuenteDato" AS ENUM ('LEVANTAMIENTO', 'OSM');

-- AlterTable
ALTER TABLE "negocios" ADD COLUMN     "fuente" "FuenteDato" NOT NULL DEFAULT 'LEVANTAMIENTO';

```

## `marketlens-back/prisma/seed.ts`

```ts
import 'dotenv/config';
import { PrismaClient, Rol } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function seed() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminUsername = process.env.ADMIN_USERNAME;
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? '10');

  if (!adminEmail || !adminPassword || !adminUsername) {
    throw new Error(
      'Faltan variables de entorno: ADMIN_EMAIL, ADMIN_PASSWORD y ADMIN_USERNAME son requeridas.',
    );
  }

  const existingAdmin = await prisma.usuario.findFirst({
    where: { rol: Rol.ADMIN },
  });

  if (existingAdmin) {
    console.log('Ya existe al menos un usuario ADMIN. Saltando creación de admin.');
  } else {
    const passwordHash = await bcrypt.hash(adminPassword, saltRounds);

    await prisma.usuario.create({
      data: {
        email: adminEmail,
        username: adminUsername,
        passwordHash,
        rol: Rol.ADMIN,
      },
    });

    console.log('Usuario ADMIN creado correctamente.');
  }

  // --- Bloque 1: ZonaLimite ($executeRaw porque geometria es Unsupported) ---
  const geojsonCebollar = JSON.stringify({
    type: 'Polygon',
    coordinates: [[
      [-79.0256548, -2.8810797],
      [-79.0247025, -2.8819215],
      [-79.0231719, -2.8820311],
      [-79.0204103, -2.880122],
      [-79.0170259, -2.8791069],
      [-79.0126539, -2.8799901],
      [-79.0097524, -2.8811616],
      [-79.0063299, -2.883545],
      [-79.0103366, -2.8867159],
      [-79.0121963, -2.8880023],
      [-79.0141332, -2.88798],
      [-79.0184162, -2.8874741],
      [-79.0220959, -2.8875156],
      [-79.0256667, -2.8853132],
      [-79.0256548, -2.8810797]
    ]]
  });

  await prisma.$executeRaw`
    INSERT INTO zonas_limite (id, nombre, geometria)
    VALUES (${randomUUID()}, 'El Cebollar', ST_SetSRID(ST_GeomFromGeoJSON(${geojsonCebollar}), 4326))
    ON CONFLICT (nombre) DO NOTHING
  `;
  console.log('ZonaLimite "El Cebollar" verificada/creada.');

  // --- Bloque 2: Categorías (createMany normal) ---
  const categorias: { nombre: string; tipo: 'COMERCIO' | 'SERVICIO' }[] = [
    { nombre: 'Tienda de abarrotes', tipo: 'COMERCIO' },
    { nombre: 'Panadería', tipo: 'COMERCIO' },
    { nombre: 'Farmacia', tipo: 'COMERCIO' },
    { nombre: 'Ferretería', tipo: 'COMERCIO' },
    { nombre: 'Bazar/papelería', tipo: 'COMERCIO' },
    { nombre: 'Licorería', tipo: 'COMERCIO' },
    { nombre: 'Tienda de ropa', tipo: 'COMERCIO' },
    { nombre: 'Florería', tipo: 'COMERCIO' },
    { nombre: 'Restaurante', tipo: 'COMERCIO' },
    { nombre: 'Comida rápida', tipo: 'COMERCIO' },
    { nombre: 'Cafetería', tipo: 'COMERCIO' },
    { nombre: 'Peluquería/salón de belleza', tipo: 'SERVICIO' },
    { nombre: 'Lavandería', tipo: 'SERVICIO' },
    { nombre: 'Gimnasio', tipo: 'SERVICIO' },
    { nombre: 'Veterinaria', tipo: 'SERVICIO' },
    { nombre: 'Consultorio médico/odontológico', tipo: 'SERVICIO' },
    { nombre: 'Taller mecánico', tipo: 'SERVICIO' },
    { nombre: 'Banco/cooperativa', tipo: 'SERVICIO' },
    { nombre: 'Guardería/centro educativo', tipo: 'SERVICIO' },
  ];

  await prisma.categoria.createMany({
    data: categorias,
    skipDuplicates: true,
  });
  console.log(`Categorías verificadas/creadas: ${categorias.length}`);
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

export default seed;

```
