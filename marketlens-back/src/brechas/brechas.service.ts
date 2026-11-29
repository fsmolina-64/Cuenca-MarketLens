import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { GeoService } from '../common/geo/geo.service';
import { QueryBrechasDto } from './dto/query-brechas.dto';

// WARNING: valor de línea base sin calibrar, ajustar con datos reales de campo.
const UMBRAL_FRECUENCIA_MINIMA = 2;

// WARNING: valor de línea base sin calibrar, ajustar con datos reales de campo.
const FACTOR_PENALIZACION_SIMILAR = 0.5;

const LIMITE_DEFAULT = 10;
const LIMITE_MAXIMO = 20;

interface CategoriaSugeridaRow {
  id: string;
  nombre: string;
  grupo: string | null;
  frecuencia: string | number;
  distanciaMasCercana: string | number;
  tieneSimilarCerca: boolean | string;
}

@Injectable()
export class BrechasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geoService: GeoService,
  ) {}

  async calcular(dto: QueryBrechasDto) {
    // Validar coordenadas (lanza 400 si no son válidas).
    this.geoService.validarCoordenadas(dto.lat, dto.lng);

    const limit = Math.min(Math.max(dto.limit ?? LIMITE_DEFAULT, 1), LIMITE_MAXIMO);

    const dentroDeZona = await this.geoService.puntoDentroDeZona(dto.lat, dto.lng);
    if (!dentroDeZona) {
      throw new BadRequestException('El punto está fuera del área de cobertura (El Cebollar).');
    }

    // Paso A + B en una sola query (sin N+1):
    //  - Frecuencia zonal >= umbral por categoría (solo negocios visibles dentro de la zona).
    //  - distanciaMasCercana: negocio más cercano de esa categoría, sin filtro de radio.
    //  - tieneSimilarCerca: existe negocio de otra categoría pero mismo grupo, dentro del radio.
    const sql = Prisma.sql`
      SELECT
        c."id",
        c."nombre",
        c."grupo",
        COUNT(n."id") AS frecuencia,
        MIN(ST_Distance(
          ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326)::geography,
          n."ubicacion"::geography
        )) AS "distanciaMasCercana",
        EXISTS (
          SELECT 1
          FROM "negocios" n2
          JOIN "categorias" c2 ON c2."id" = n2."categoriaId"
          WHERE n2."oculto" = false
            AND c2."grupo" = c."grupo"
            AND c2."id" <> c."id"
            AND ST_DWithin(
              n2."ubicacion"::geography,
              ST_SetSRID(ST_MakePoint(${dto.lng}, ${dto.lat}), 4326)::geography,
              ${dto.radioMetros}
            )
        ) AS "tieneSimilarCerca"
      FROM "categorias" c
      JOIN "negocios" n ON n."categoriaId" = c."id" AND n."oculto" = false
      WHERE ST_Within(n."ubicacion", (SELECT "geometria" FROM "zonas_limite" LIMIT 1))
      GROUP BY c."id", c."nombre", c."grupo"
      HAVING COUNT(n."id") >= ${UMBRAL_FRECUENCIA_MINIMA}
      ORDER BY frecuencia DESC
    `;

    const rows: any[] = await this.prisma.$queryRaw(sql);

    const universoCategorias = rows.length;

    const categoriasSugeridas = rows
      .map((row) => {
        const distancia = Number(row.distanciaMasCercana);
        const tieneSimilar =
          row.tieneSimilarCerca === true || row.tieneSimilarCerca === 'true';
        const score = distancia * (tieneSimilar ? 1 - FACTOR_PENALIZACION_SIMILAR : 1);

        return {
          categoriaId: row.id,
          nombre: row.nombre,
          grupo: row.grupo ?? null,
          distanciaMasCercanaMetros: distancia,
          tieneSimilarCerca: tieneSimilar,
          score: Number(score.toFixed(2)),
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    // TODO: factor demográfico (perfil poblacional del Censo INEC 2022 vía sectores_censales)
    // pendiente — la tabla está vacía hasta que se cargue el levantamiento. Cuando exista,
    // se agrega como un quinto ponderador a este mismo score, no como un servicio nuevo.

    return {
      puntoDentroDeZona: true,
      universoCategorias,
      categoriasSugeridas,
    };
  }
}
