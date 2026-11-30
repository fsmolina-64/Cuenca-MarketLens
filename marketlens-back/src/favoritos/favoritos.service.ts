import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NegocioService } from '../negocios/negocios.service';

@Injectable()
export class FavoritoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly negocioService: NegocioService,
  ) {}

  async create(usuarioId: string, negocioId: string, rol: string) {
    // Reutiliza la misma validación de existencia/visibilidad que el detalle
    // de negocio: si no existe o está oculto para este rol, 404 aquí también.
    await this.negocioService.findOne(negocioId, rol);

    const existente = await this.prisma.favoritoNegocio.findUnique({
      where: { usuarioId_negocioId: { usuarioId, negocioId } },
    });
    if (existente) {
      // Idempotente: un segundo POST del mismo par no es error.
      // El @@unique del schema ya lo impediría a nivel DB si insertáramos de nuevo.
      return { ...existente, yaExistia: true };
    }

    const nuevo = await this.prisma.favoritoNegocio.create({
      data: { usuarioId, negocioId },
    });
    return { ...nuevo, yaExistia: false };
  }

  findAll(usuarioId: string) {
    return this.prisma.favoritoNegocio.findMany({
      where: {
        usuarioId,
        // Un negocio marcado oculto después de ser favoriteado deja de
        // aparecer aquí: misma regla de visibilidad del resto del módulo.
        negocio: { oculto: false },
      },
      include: {
        negocio: {
          select: {
            id: true,
            nombre: true,
            descripcion: true,
            direccion: true,
            fuente: true,
            categoria: { select: { id: true, nombre: true, tipo: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async remove(usuarioId: string, negocioId: string) {
    const existente = await this.prisma.favoritoNegocio.findUnique({
      where: { usuarioId_negocioId: { usuarioId, negocioId } },
    });
    if (!existente) {
      throw new NotFoundException(
        `El negocio con id "${negocioId}" no está en tus favoritos.`,
      );
    }
    await this.prisma.favoritoNegocio.delete({ where: { id: existente.id } });
    return { message: 'Negocio eliminado de favoritos.' };
  }
}
