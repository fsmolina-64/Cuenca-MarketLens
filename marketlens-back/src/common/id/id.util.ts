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
