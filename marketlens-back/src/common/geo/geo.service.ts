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
