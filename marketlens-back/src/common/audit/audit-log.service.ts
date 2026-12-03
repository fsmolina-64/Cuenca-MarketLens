import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export const ACCION_AUDITORIA = {
  CREAR: 'crear',
  ACTUALIZAR: 'actualizar',
  ELIMINAR: 'eliminar',
  DESACTIVAR: 'desactivar',
} as const;

export type AccionAuditoria = (typeof ACCION_AUDITORIA)[keyof typeof ACCION_AUDITORIA];

@Injectable()
export class AuditLogService {
  /**
   * Registra una acción administrativa. SIEMPRE debe llamarse con el cliente
   * de una transacción activa (tx), nunca con PrismaService directo — así el
   * registro de auditoría y el cambio que audita son atómicos: si uno falla,
   * se revierten los dos.
   */
  async registrar(
    tx: Prisma.TransactionClient,
    params: {
      adminId: string;
      accion: AccionAuditoria;
      entidad: string;
      entidadId: string;
      detalle?: Record<string, unknown>;
    },
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        adminId: params.adminId,
        accion: params.accion,
        entidad: params.entidad,
        entidadId: params.entidadId,
        detalle: params.detalle as Prisma.InputJsonValue | undefined,
      },
    });
  }
}
