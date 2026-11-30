import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { NotificacionService } from './notificaciones.service';
import { CreateNotificacionDto } from './dto/create-notificacion.dto';
import { UpdateNotificacionDto } from './dto/update-notificacion.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('notificaciones')
export class NotificacionController {
  constructor(private readonly notificacionService: NotificacionService) {}

  @Roles(Rol.ADMIN)
  @Post()
  create(@Body() dto: CreateNotificacionDto) {
    return this.notificacionService.create(dto);
  }

  @Get()
  findAll(@Req() req: UsuarioRequest) {
    return this.notificacionService.findAll(req.user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.notificacionService.findOne(id, req.user.id, req.user.rol);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateNotificacionDto,
    @Req() req: UsuarioRequest,
  ) {
    return this.notificacionService.update(id, dto, req.user.id, req.user.rol);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.notificacionService.remove(id, req.user.id, req.user.rol);
  }
}
