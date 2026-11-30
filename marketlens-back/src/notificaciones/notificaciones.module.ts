import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificacionService } from './notificaciones.service';
import { NotificacionController } from './notificaciones.controller';

@Module({
  controllers: [NotificacionController],
  providers: [NotificacionService, PrismaService],
})
export class NotificacionModule {}
