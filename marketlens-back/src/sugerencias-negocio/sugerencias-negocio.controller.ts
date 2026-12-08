import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Req,
  Query,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { SugerenciasNegocioService } from './sugerencias-negocio.service';
import { CreateSugerenciaDto } from './dto/create-sugerencia.dto';
import { RechazarSugerenciaDto } from './dto/rechazar-sugerencia.dto';
import { QuerySugerenciaDto } from './dto/query-sugerencia.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('sugerencias-negocio')
export class SugerenciasNegocioController {
  constructor(private readonly sugerenciasNegocioService: SugerenciasNegocioService) {}

  @Post()
  create(@Body() dto: CreateSugerenciaDto, @Req() req: UsuarioRequest) {
    return this.sugerenciasNegocioService.create(dto, req.user.id);
  }

  @Get()
  @Roles(Rol.ADMIN)
  findAll(@Query() dto: QuerySugerenciaDto, @Req() req: UsuarioRequest) {
    return this.sugerenciasNegocioService.findAll(dto);
  }

  @Patch(':id/rechazar')
  @Roles(Rol.ADMIN)
  rechazar(
    @Param('id') id: string,
    @Body() dto: RechazarSugerenciaDto,
    @Req() req: UsuarioRequest,
  ) {
    return this.sugerenciasNegocioService.rechazar(id, dto, req.user.id);
  }
}
