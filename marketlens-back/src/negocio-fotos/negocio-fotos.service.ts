import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseStorageService } from '../common/supabase-storage/supabase-storage.service';
import { AuditLogService, ACCION_AUDITORIA } from '../common/audit/audit-log.service';
import { ReordenarFotosDto } from './dto/reordenar-fotos.dto';
import { Multer } from 'multer';
import { generarId } from '../common/id/id.util';

const MAX_FOTOS = 4;
const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class NegocioFotosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async subirFoto(
    negocioId: string,
    file: Multer.File,
    usuarioId: string,
  ) {
    const negocio = await this.prisma.negocio.findUnique({
      where: { id: negocioId },
      select: { id: true },
    });

    if (!negocio) {
      throw new BadRequestException(
        `El negocio con id "${negocioId}" no existe.`,
      );
    }

    const fotosExistentes = await this.prisma.negocioFoto.count({
      where: { negocioId },
    });

    if (fotosExistentes >= MAX_FOTOS) {
      throw new BadRequestException(
        'Este negocio ya tiene el máximo de 4 fotos permitidas.',
      );
    }

    const ext = MIME_TO_EXT[file.mimetype as keyof typeof MIME_TO_EXT];
    const id = generarId();
    const storagePath = `negocios/${negocioId}/${id}.${ext}`;

    let url: string;
    try {
      url = await this.storage.subir(storagePath, file.buffer, file.mimetype);
    } catch {
      throw new BadRequestException(
        'No se pudo subir la foto. Intenta nuevamente.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const creada = await tx.negocioFoto.create({
        data: {
          id,
          negocioId,
          url,
          storagePath,
          orden: fotosExistentes,
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.CREAR,
        entidad: 'NegocioFoto',
        entidadId: id,
        detalle: { negocioId, orden: fotosExistentes },
      });

      return creada;
    });
  }

  async reemplazarFoto(
    fotoId: string,
    file: Multer.File,
    usuarioId: string,
  ) {
    const foto = await this.prisma.negocioFoto.findUnique({
      where: { id: fotoId },
      select: {
        id: true,
        negocioId: true,
        storagePath: true,
        orden: true,
      },
    });

    if (!foto) {
      throw new NotFoundException(`La foto con id "${fotoId}" no existe.`);
    }

    const ext = MIME_TO_EXT[file.mimetype as keyof typeof MIME_TO_EXT];
    const id = generarId();
    const storagePath = `negocios/${foto.negocioId}/${id}.${ext}`;

    let url: string;
    try {
      url = await this.storage.subir(storagePath, file.buffer, file.mimetype);
    } catch {
      throw new BadRequestException(
        'No se pudo subir la foto. Intenta nuevamente.',
      );
    }

    // Borrar el objeto anterior (si falla, no fallamos la operación completa)
    try {
      await this.storage.eliminar(foto.storagePath);
    } catch {
      // Ignorar: el archivo nuevo ya está disponible
    }

    return this.prisma.$transaction(async (tx) => {
      const actualizada = await tx.negocioFoto.update({
        where: { id: fotoId },
        data: {
          url,
          storagePath,
        },
      });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'NegocioFoto',
        entidadId: fotoId,
        detalle: { negocioId: foto.negocioId, accion: 'reemplazo de imagen' },
      });

      return actualizada;
    });
  }

  async eliminarFoto(fotoId: string, usuarioId: string) {
    const foto = await this.prisma.negocioFoto.findUnique({
      where: { id: fotoId },
      select: {
        id: true,
        negocioId: true,
        storagePath: true,
      },
    });

    if (!foto) {
      throw new NotFoundException(`La foto con id "${fotoId}" no existe.`);
    }

    // Borrar de Storage (ignorar si ya no existe)
    try {
      await this.storage.eliminar(foto.storagePath);
    } catch {
      // Ignorar
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.negocioFoto.delete({ where: { id: fotoId } });

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ELIMINAR,
        entidad: 'NegocioFoto',
        entidadId: fotoId,
        detalle: { negocioId: foto.negocioId },
      });

      return { message: 'Foto eliminada correctamente.' };
    });
  }

  async reordenarFotos(
    negocioId: string,
    dto: ReordenarFotosDto,
    usuarioId: string,
  ) {
    const fotosExistentes = await this.prisma.negocioFoto.findMany({
      where: { negocioId },
      select: { id: true },
    });

    const idsExistentes = new Set(fotosExistentes.map((f) => f.id));
    const idsEnviados = new Set(dto.ordenIds);

    if (
      idsEnviados.size !== idsExistentes.size ||
      ![...idsEnviados].every((id) => idsExistentes.has(id))
    ) {
      throw new BadRequestException(
        'El listado de fotos no coincide con las fotos actuales de este negocio.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updates = dto.ordenIds.map((id, index) =>
        tx.negocioFoto.update({
          where: { id },
          data: { orden: index },
        }),
      );
      await Promise.all(updates);

      await this.auditLogService.registrar(tx, {
        adminId: usuarioId,
        accion: ACCION_AUDITORIA.ACTUALIZAR,
        entidad: 'NegocioFoto',
        entidadId: negocioId,
        detalle: { nuevoOrden: dto.ordenIds },
      });

      return tx.negocioFoto.findMany({
        where: { negocioId },
        orderBy: { orden: 'asc' },
        select: { id: true, url: true, orden: true },
      });
    });
  }
}
