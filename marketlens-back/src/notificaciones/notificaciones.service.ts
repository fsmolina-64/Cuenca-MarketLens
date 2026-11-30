import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Rol } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificacionDto } from './dto/create-notificacion.dto';
import { UpdateNotificacionDto } from './dto/update-notificacion.dto';

@Injectable()
export class NotificacionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateNotificacionDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: dto.usuarioId },
    });
    if (!usuario) {
      throw new BadRequestException(
        `El usuario con id "${dto.usuarioId}" no existe.`,
      );
    }

    if (dto.negocioId) {
      const negocio = await this.prisma.negocio.findUnique({
        where: { id: dto.negocioId },
      });
      if (!negocio) {
        throw new BadRequestException(
          `El negocio con id "${dto.negocioId}" no existe.`,
        );
      }
    }

    return this.prisma.notificacion.create({
      data: {
        usuarioId: dto.usuarioId,
        negocioId: dto.negocioId ?? null,
        mensaje: dto.mensaje,
        tipo: dto.tipo,
      },
    });
  }

  findAll(usuarioId: string) {
    return this.prisma.notificacion.findMany({
      where: { usuarioId },
      orderBy: { fecha: 'desc' },
    });
  }

  async findOne(id: string, usuarioId: string, rol: string) {
    const notificacion = await this.prisma.notificacion.findUnique({
      where: { id },
    });
    const esDueno = notificacion?.usuarioId === usuarioId;
    if (!notificacion || (rol !== Rol.ADMIN && !esDueno)) {
      // 404, nunca 403: mismo patrón que ConsultaPunto.
      throw new NotFoundException(`La notificación con id "${id}" no existe.`);
    }
    return notificacion;
  }

  async update(
    id: string,
    dto: UpdateNotificacionDto,
    usuarioId: string,
    rol: string,
  ) {
    const existente = await this.findOne(id, usuarioId, rol);
    const esAdmin = rol === Rol.ADMIN;

    const tocaCamposDeAdmin =
      dto.mensaje !== undefined || dto.tipo !== undefined || dto.negocioId !== undefined;
    if (!esAdmin && tocaCamposDeAdmin) {
      throw new BadRequestException(
        'Solo un administrador puede modificar mensaje, tipo o negocioId. Un usuario solo puede cambiar "leido".',
      );
    }

    if (esAdmin && dto.negocioId) {
      const negocio = await this.prisma.negocio.findUnique({
        where: { id: dto.negocioId },
      });
      if (!negocio) {
        throw new BadRequestException(
          `El negocio con id "${dto.negocioId}" no existe.`,
        );
      }
    }

    return this.prisma.notificacion.update({
      where: { id: existente.id },
      data: {
        ...(dto.leido !== undefined && { leido: dto.leido }),
        ...(esAdmin && dto.mensaje !== undefined && { mensaje: dto.mensaje }),
        ...(esAdmin && dto.tipo !== undefined && { tipo: dto.tipo }),
        ...(esAdmin && dto.negocioId !== undefined && { negocioId: dto.negocioId }),
      },
    });
  }

  async remove(id: string, usuarioId: string, rol: string) {
    const existente = await this.findOne(id, usuarioId, rol);
    await this.prisma.notificacion.delete({ where: { id: existente.id } });
    return { message: 'Notificación eliminada correctamente.' };
  }
}
