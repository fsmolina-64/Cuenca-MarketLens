import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GeoService, PerfilDemografico } from '../common/geo/geo.service';
import { generarId } from '../common/id/id.util';
import { NegocioService } from '../negocios/negocios.service';
import { BrechasService } from '../brechas/brechas.service';
import { CreateConsultaPuntoDto } from './dto/create-consulta-punto.dto';
import { UpdateConsultaPuntoDto } from './dto/update-consulta-punto.dto';
import { QueryConsultaPuntoDto } from './dto/query-consulta-punto.dto';

interface ConsultaPuntoRow {
  id: string;
  usuarioId: string;
  resultado: any;
  esFavorito: boolean;
  fecha: Date;
  lat: number | string;
  lng: number | string;
}

@Injectable()
export class ConsultasPuntoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoService: GeoService,
    private readonly negociosService: NegocioService,
    private readonly brechasService: BrechasService,
  ) {}

  async create(dto: CreateConsultaPuntoDto, usuarioId: string, rol: string) {
    // 1. Validar coordenadas explícitamente (mensaje más claro si el valor es basura).
    this.geoService.validarCoordenadas(dto.lat, dto.lng);

    // 2. Verificar que el punto esté dentro de zonas_limite.
    const dentroDeZona = await this.geoService.puntoDentroDeZona(dto.lat, dto.lng);
    if (!dentroDeZona) {
      throw new BadRequestException('El punto está fuera del área de cobertura (El Cebollar).');
    }

    // 3. Negocios cercanos (máximo 50 para obtener el contexto completo).
    const negociosCercanos = await this.negociosService.findAll(
      {
        lat: dto.lat,
        lng: dto.lng,
        radioMetros: dto.radioMetros,
        page: 1,
        limit: 50,
      },
      rol,
    );

    // 4. Brechas del punto.
    const brechas = await this.brechasService.calcular({
      lat: dto.lat,
      lng: dto.lng,
      radioMetros: dto.radioMetros,
      limit: 10,
    });

    // 4.5. Perfil demográfico del entorno (interpolación areal sobre sectores_censales).
    const perfilDemografico: PerfilDemografico =
      await this.geoService.calcularPerfilDemografico({
        lat: dto.lat,
        lng: dto.lng,
        radioMetros: dto.radioMetros,
      });

    // 5. Armar objeto resultado.
    const resultado = {
      negociosCercanos: negociosCercanos.data,
      brechas: brechas.categoriasSugeridas,
      perfilDemografico,
    };

    // 6. INSERT crudo (id, usuarioId, ubicacion, resultado::jsonb, esFavorito, fecha).
    const punto = this.geoService.puntoSql(dto.lat, dto.lng);
    const coords = this.geoService.seleccionarCoordenadas('ubicacion');
    const id = generarId();

    const sql = Prisma.sql`
      INSERT INTO "consultas_punto" (
        "id", "usuarioId", "ubicacion", "resultado", "esFavorito", "fecha"
      )
      VALUES (
        ${id},
        ${usuarioId},
        ${punto},
        ${JSON.stringify(resultado)}::jsonb,
        false,
        now()
      )
      RETURNING
        "id", "usuarioId", "resultado", "esFavorito", "fecha",
        ${coords}
    `;

    const rows: any[] = await this.prisma.$queryRaw(sql);
    const [row] = rows;
    if (!row) {
      throw new BadRequestException('No se pudo crear la consulta.');
    }

    return {
      id: row.id,
      lat: Number(row.lat),
      lng: Number(row.lng),
      resultado: row.resultado,
      esFavorito: row.esFavorito,
      fecha: row.fecha,
    };
  }

  async findAll(usuarioId: string, dto: QueryConsultaPuntoDto) {
    const page = Math.max(dto.page ?? 1, 1);
    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;

    const condiciones: Prisma.Sql[] = [
      Prisma.sql`cp."usuarioId" = ${usuarioId}`,
    ];
    if (dto.esFavorito !== undefined && dto.esFavorito !== null) {
      condiciones.push(Prisma.sql`cp."esFavorito" = ${dto.esFavorito}`);
    }

    const whereSql =
      condiciones.length > 0
        ? Prisma.sql`WHERE ${Prisma.join(condiciones, ' AND ')}`
        : Prisma.sql``;

    const coords = this.geoService.seleccionarCoordenadas('ubicacion', 'cp');

    const dataSql = Prisma.sql`
      SELECT
        cp."id", cp."usuarioId", cp."resultado", cp."esFavorito", cp."fecha",
        ${coords}
      FROM "consultas_punto" cp
      ${whereSql}
      ORDER BY cp."fecha" DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countSql = Prisma.sql`
      SELECT COUNT(*) AS total
      FROM "consultas_punto" cp
      ${whereSql}
    `;

    const dataRows: any[] = await this.prisma.$queryRaw(dataSql);
    const countRows: any[] = await this.prisma.$queryRaw(countSql);

    const total = Number(countRows[0]?.total ?? 0);

    return {
      data: dataRows.map((row) => ({
        id: row.id,
        lat: Number(row.lat),
        lng: Number(row.lng),
        resultado: row.resultado,
        esFavorito: row.esFavorito,
        fecha: row.fecha,
      })),
      total,
      page,
      limit,
    };
  }

  async findOne(id: string, usuarioId: string) {
    const row = await this.buscarConsultaRaw(id, usuarioId);
    if (!row) {
      throw new NotFoundException(`La consulta con id "${id}" no existe.`);
    }
    return {
      id: row.id,
      lat: Number(row.lat),
      lng: Number(row.lng),
      resultado: row.resultado,
      esFavorito: row.esFavorito,
      fecha: row.fecha,
    };
  }

  async update(id: string, usuarioId: string, dto: UpdateConsultaPuntoDto) {
    // Confirmar pertenencia (reutiliza el 404 de findOne).
    await this.findOne(id, usuarioId);

    const updated = await this.prisma.consultaPunto.update({
      where: { id },
      data: { esFavorito: dto.esFavorito },
    });

    return {
      id: updated.id,
      esFavorito: updated.esFavorito,
      fecha: updated.fecha,
    };
  }

  async remove(id: string, usuarioId: string) {
    // Confirmar pertenencia (reutiliza el 404 de findOne).
    await this.findOne(id, usuarioId);

    await this.prisma.consultaPunto.delete({ where: { id } });

    return { message: 'Consulta eliminada correctamente.' };
  }

  /* ======================== privados ======================== */

  private async buscarConsultaRaw(id: string, usuarioId: string): Promise<ConsultaPuntoRow | null> {
    const coords = this.geoService.seleccionarCoordenadas('ubicacion', 'cp');
    const sql = Prisma.sql`
      SELECT
        cp."id", cp."usuarioId", cp."resultado", cp."esFavorito", cp."fecha",
        ${coords}
      FROM "consultas_punto" cp
      WHERE cp."id" = ${id}
        AND cp."usuarioId" = ${usuarioId}
    `;
    const rows: any[] = await this.prisma.$queryRaw(sql);
    return (rows[0] as ConsultaPuntoRow | undefined) ?? null;
  }
}
