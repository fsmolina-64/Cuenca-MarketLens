/**
 * osm-import.ts
 *
 * Lee scripts/osm-reporte.json (YA REVISADO A MANO por ti) e inserta los
 * negocios con estado "OK" en la base de datos real, replicando el mismo
 * patrón que usa NegocioService.create(): mismo tipo de id (cuid), mismo
 * ST_SetSRID(ST_MakePoint(lng, lat), 4326), mismo registro de auditoría,
 * fuente = 'OSM'.
 *
 * Requiere las mismas variables de entorno que el backend. PrismaClient usa
 * DATABASE_URL; DIRECT_URL queda para la CLI/migraciones de Prisma. Correr
 * desde la carpeta marketlens-back, donde ya existe el .env y
 * @prisma/client generado, para que dotenv encuentre el archivo.
 *
 * ⚠️ NO PROBADO EN VIVO: no ejecutar sin autorización explícita. Escribe
 * en la base real configurada en .env (DATABASE_URL / DIRECT_URL).
 *
 * La acción de auditoría se toma de ACCION_AUDITORIA.CREAR
 * (src/common/audit/audit-log.service.ts), cuyo valor real es 'crear'.
 *
 * Uso (desde marketlens-back, para que dotenv encuentre el .env):
 *   npx ts-node scripts/osm-import.ts
 */

import 'dotenv/config';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { PrismaClient, Rol } from '@prisma/client';
import cuid from 'cuid';
import {
  ACCION_AUDITORIA,
  AuditLogService,
} from '../src/common/audit/audit-log.service';

const prisma = new PrismaClient();
const auditLog = new AuditLogService();

// Distancia mínima (metros) para considerar que un punto ya existe en tu
// tabla "negocios" (evita duplicar si ya lo levantaste a mano en campo,
// o si corres este script más de una vez).
const RADIO_DEDUP_METROS = 15;

interface FilaReporte {
  osmId: number;
  nombre: string | null;
  categoriaSugerida: string | null;
  lat: number;
  lng: number;
  direccion: string | null;
  telefono: string | null;
  sitioWeb: string | null;
  estado: 'OK' | 'DESCARTADO';
}

async function obtenerAdmin(): Promise<{ id: string }> {
  const admin = await prisma.usuario.findFirst({ where: { rol: Rol.ADMIN } });
  if (!admin) {
    throw new Error(
      'No existe ningún usuario con rol ADMIN en la base de datos. ' +
        'Se necesita uno real para "creadoPorId" y para el audit log.',
    );
  }
  return admin;
}

async function existeCerca(lat: number, lng: number): Promise<boolean> {
  const rows: { total: bigint }[] = await prisma.$queryRaw`
    SELECT COUNT(*)::bigint AS total
    FROM "negocios"
    WHERE ST_DWithin(
      "ubicacion"::geography,
      ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
      ${RADIO_DEDUP_METROS}
    )
  `;
  return Number(rows[0]?.total ?? 0) > 0;
}

async function main() {
  const rutaReporte = resolve(__dirname, 'osm-reporte.json');
  const filas: FilaReporte[] = JSON.parse(readFileSync(rutaReporte, 'utf-8'));

  const candidatas = filas.filter((f) => f.estado === 'OK' && f.categoriaSugerida && f.nombre);
  console.log(`Candidatas a insertar (ya filtradas por "OK" en el reporte): ${candidatas.length}`);

  const admin = await obtenerAdmin();

  const categorias = await prisma.categoria.findMany({ where: { activo: true } });
  const idPorNombre = new Map(categorias.map((c) => [c.nombre, c.id]));

  let insertados = 0;
  let saltadosPorDuplicado = 0;
  let saltadosPorCategoria = 0;

  for (const fila of candidatas) {
    const categoriaId = idPorNombre.get(fila.categoriaSugerida!);
    if (!categoriaId) {
      console.warn(`[SALTADO] "${fila.nombre}": categoría "${fila.categoriaSugerida}" no existe o está inactiva.`);
      saltadosPorCategoria++;
      continue;
    }

    if (await existeCerca(fila.lat, fila.lng)) {
      console.warn(`[SALTADO] "${fila.nombre}": ya hay un negocio a menos de ${RADIO_DEDUP_METROS}m.`);
      saltadosPorDuplicado++;
      continue;
    }

    const id = cuid();

    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO "negocios" (
          "id", "nombre", "categoriaId", "descripcion", "telefono", "whatsapp",
          "facebook", "instagram", "sitioWeb", "ubicacion", "direccion",
          "creadoPorId", "updatedAt", "fuente"
        ) VALUES (
          ${id},
          ${fila.nombre},
          ${categoriaId},
          NULL,
          ${fila.telefono},
          NULL, NULL, NULL,
          ${fila.sitioWeb},
          ST_SetSRID(ST_MakePoint(${fila.lng}, ${fila.lat}), 4326),
          ${fila.direccion},
          ${admin.id},
          now(),
          ${'OSM'}::"FuenteDato"
        )
      `;

      // Mismo camino que NegocioService.create(): registrar() hace el insert
      // del audit log dentro de la misma transacción que el negocio.
      await auditLog.registrar(tx, {
        adminId: admin.id,
        accion: ACCION_AUDITORIA.CREAR, // 'crear'
        entidad: 'Negocio',
        entidadId: id,
        detalle: {
          nombre: fila.nombre,
          categoriaId,
          origen: 'osm-import.ts',
          osmId: fila.osmId,
        },
      });
    });

    console.log(`[OK] "${fila.nombre}" insertado.`);
    insertados++;
  }

  console.log(
    `\nResumen: ${insertados} insertados, ${saltadosPorDuplicado} saltados por duplicado, ${saltadosPorCategoria} saltados por categoría inválida.`,
  );
}

main()
  .catch((e) => {
    console.error('Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
