/**
 * osm-fetch-report.ts
 *
 * Busca negocios públicos en OpenStreetMap (vía Overpass API) dentro del
 * polígono de "El Cebollar" (el mismo que seed.ts inserta en zonas_limite)
 * y genera un archivo de reporte para revisión manual.
 *
 * NO toca la base de datos. Correr esto primero, revisar el JSON resultante,
 * y recién después correr osm-import.ts.
 *
 * Requiere Node 18+ (fetch nativo). Sin dependencias de Prisma.
 *
 * Uso (desde la carpeta marketlens-back, junto a tu seed.ts):
 *   npx ts-node scripts/osm-fetch-report.ts
 *
 * Salida:
 *   scripts/osm-reporte.json
 */

import { writeFileSync } from 'fs';
import { resolve } from 'path';

// Mismo polígono que seed.ts usa para "El Cebollar" en zonas_limite.
// Ahí está como [lng, lat]; Overpass necesita el filtro "poly" como "lat lon".
const POLIGONO_CEBOLLAR: [number, number][] = [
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
  [-79.0256548, -2.8810797],
];

const POLY_OVERPASS = POLIGONO_CEBOLLAR.map(([lng, lat]) => `${lat} ${lng}`).join(' ');

// ------------------------------------------------------------------
// Mapeo tag de OpenStreetMap -> nombre EXACTO de tu tabla "categorias".
// Si cambias un nombre de categoría en Supabase, cambialo también aquí
// (el import falla silenciosamente -> queda como DESCARTADO, no como error).
// ------------------------------------------------------------------
interface Mapeo {
  key: string;
  value: string;
  categoria: string;
}

const MAPEO_CATEGORIAS: Mapeo[] = [
  { key: 'shop', value: 'convenience', categoria: 'Tienda de abarrotes' },
  { key: 'shop', value: 'bakery', categoria: 'Panadería' },
  { key: 'amenity', value: 'pharmacy', categoria: 'Farmacia' },
  { key: 'shop', value: 'hardware', categoria: 'Ferretería' },
  { key: 'shop', value: 'stationery', categoria: 'Bazar/papelería' },
  { key: 'shop', value: 'alcohol', categoria: 'Licorería' },
  { key: 'shop', value: 'clothes', categoria: 'Tienda de ropa' },
  { key: 'shop', value: 'florist', categoria: 'Florería' },
  { key: 'amenity', value: 'restaurant', categoria: 'Restaurante' },
  { key: 'amenity', value: 'fast_food', categoria: 'Comida rápida' },
  { key: 'amenity', value: 'cafe', categoria: 'Cafetería' },
  { key: 'shop', value: 'hairdresser', categoria: 'Peluquería/salón de belleza' },
  { key: 'shop', value: 'laundry', categoria: 'Lavandería' },
  { key: 'leisure', value: 'fitness_centre', categoria: 'Gimnasio' },
  { key: 'amenity', value: 'veterinary', categoria: 'Veterinaria' },
  { key: 'amenity', value: 'doctors', categoria: 'Consultorio médico/odontológico' },
  { key: 'amenity', value: 'dentist', categoria: 'Consultorio médico/odontológico' },
  { key: 'shop', value: 'car_repair', categoria: 'Taller mecánico' },
  { key: 'amenity', value: 'bank', categoria: 'Banco/cooperativa' },
  { key: 'amenity', value: 'kindergarten', categoria: 'Guardería/centro educativo' },
  { key: 'amenity', value: 'school', categoria: 'Guardería/centro educativo' },
];

interface OsmElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface FilaReporte {
  osmId: number;
  osmTipo: string;
  nombre: string | null;
  categoriaSugerida: string | null;
  lat: number;
  lng: number;
  direccion: string | null;
  telefono: string | null;
  sitioWeb: string | null;
  tagsOriginales: Record<string, string>;
  estado: 'OK' | 'DESCARTADO';
  motivo: string | null;
}

// El endpoint principal suele responder 502 cuando está a capacidad.
// Se prueban espejos oficiales/comunitarios antes de rendirse.
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

async function consultarOverpass(
  query: string,
): Promise<{ elements: OsmElement[]; remark?: string }> {
  let ultimoError: Error | null = null;

  for (let intento = 0; intento < 5; intento++) {
    if (intento > 0) {
      const esperaMs = 10000 * 2 ** (intento - 1);
      console.warn(`Esperando ${esperaMs / 1000}s antes de reintentar...`);
      await new Promise((r) => setTimeout(r, esperaMs));
    }

    for (const endpoint of OVERPASS_ENDPOINTS) {
      let respuesta: Response;
      try {
        respuesta = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain',
            // Overpass rechaza (406) el User-Agent por defecto de Node ("node").
            'User-Agent': 'CuencaMarketLens/1.0 (script osm-fetch-report)',
          },
          body: query,
        });
      } catch (e) {
        ultimoError = e instanceof Error ? e : new Error(String(e));
        console.warn(`No se pudo conectar a ${endpoint}: ${ultimoError.message}`);
        continue;
      }

      if (respuesta.ok) {
        const texto = await respuesta.text();
        try {
          return JSON.parse(texto) as {
            elements: OsmElement[];
            remark?: string;
          };
        } catch {
          // Algunos espejos responden 200 con XML/HTML cuando están saturados.
          ultimoError = new Error(
            `Overpass (${endpoint}) devolvió una respuesta que no es JSON: ${texto
              .replace(/\s+/g, ' ')
              .slice(0, 300)}`,
          );
          console.warn(`${ultimoError.message} — probando otro endpoint...`);
          continue;
        }
      }

      const cuerpo = (await respuesta.text()).replace(/\s+/g, ' ');
      const error = new Error(
        `Overpass (${endpoint}) respondió ${respuesta.status}: ${cuerpo.slice(0, 300)}`,
      );

      // Un 4xx (salvo 429 Too Many Requests) es un error de la consulta:
      // reintentar contra otro espejo no lo va a arreglar.
      if (
        respuesta.status >= 400 &&
        respuesta.status < 500 &&
        respuesta.status !== 429
      ) {
        throw error;
      }

      ultimoError = error;
      console.warn(`${error.message} — probando otro endpoint...`);
    }
  }

  throw ultimoError ?? new Error('No se pudo consultar la API de Overpass.');
}

function construirQueryOverpass(): string {
  // node = solo puntos. Los negocios mapeados como "way" (ej. un edificio
  // completo etiquetado como tienda) no se incluyen en esta primera versión.
  const filtros = MAPEO_CATEGORIAS
    .map((m) => `node["${m.key}"="${m.value}"](poly:"${POLY_OVERPASS}");`)
    .join('\n  ');

  return `
[out:json][timeout:90];
(
  ${filtros}
);
out body;
`.trim();
}

function construirDireccion(tags: Record<string, string>): string | null {
  const partes = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean);
  return partes.length > 0 ? partes.join(' ') : null;
}

function mapearCategoria(tags: Record<string, string>): { categoria: string | null; motivo: string | null } {
  for (const m of MAPEO_CATEGORIAS) {
    if (tags[m.key] === m.value) {
      return { categoria: m.categoria, motivo: null };
    }
  }
  return { categoria: null, motivo: 'Tag de OSM sin mapeo a ninguna categoría conocida' };
}

async function main() {
  const query = construirQueryOverpass();
  console.log('Consultando Overpass API (OpenStreetMap)...');

  const data = await consultarOverpass(query);

  // Overpass devuelve HTTP 200 incluso cuando la consulta falla o expira;
  // en ese caso el problema viene en "remark" y "elements" puede estar vacío.
  if (data.remark) {
    console.warn(`Overpass devolvió un aviso: ${data.remark}`);
  }
  console.log(`Overpass devolvió ${data.elements.length} elementos.`);

  const filas: FilaReporte[] = data.elements.map((el) => {
    const tags = el.tags ?? {};
    const lat = el.lat ?? el.center?.lat ?? 0;
    const lng = el.lon ?? el.center?.lon ?? 0;
    const nombre = tags.name ?? null;

    if (!nombre) {
      return {
        osmId: el.id,
        osmTipo: el.type,
        nombre: null,
        categoriaSugerida: null,
        lat,
        lng,
        direccion: construirDireccion(tags),
        telefono: tags.phone ?? null,
        sitioWeb: tags.website ?? null,
        tagsOriginales: tags,
        estado: 'DESCARTADO',
        motivo: 'Sin campo "name" en OSM: no se puede crear un negocio sin nombre',
      };
    }

    const { categoria, motivo } = mapearCategoria(tags);

    return {
      osmId: el.id,
      osmTipo: el.type,
      nombre,
      categoriaSugerida: categoria,
      lat,
      lng,
      direccion: construirDireccion(tags),
      telefono: tags.phone ?? null,
      sitioWeb: tags.website ?? null,
      tagsOriginales: tags,
      estado: categoria ? 'OK' : 'DESCARTADO',
      motivo,
    };
  });

  const ok = filas.filter((f) => f.estado === 'OK');
  const descartados = filas.filter((f) => f.estado === 'DESCARTADO');

  const rutaSalida = resolve(__dirname, 'osm-reporte.json');
  writeFileSync(rutaSalida, JSON.stringify(filas, null, 2), 'utf-8');

  console.log(`\nListo: ${ok.length} negocios mapeados, ${descartados.length} descartados.`);
  console.log(`Reporte completo en: ${rutaSalida}`);
  console.log('\nANTES de correr osm-import.ts, revisa el archivo a mano:');
  console.log('- Borra filas que no correspondan (negocio cerrado, mal ubicado, duplicado obvio).');
  console.log('- Corrige "categoriaSugerida" si quedó mal asignada.');
  console.log('- Las filas con estado "DESCARTADO" no se van a insertar.');
}

main().catch((e) => {
  console.error('Error:', e);
  process.exit(1);
});
