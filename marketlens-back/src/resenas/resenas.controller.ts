import { Controller, Get, Post, Patch, Delete, Body, Param, Req, Query } from '@nestjs/common';
import { Request } from 'express';
import { ResenaService } from './resenas.service';
import { CreateResenaDto } from './dto/create-resena.dto';
import { UpdateResenaDto } from './dto/update-resena.dto';
import { QueryResenaDto } from './dto/query-resena.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('resenas')
export class ResenasController {
  constructor(private readonly resenaService: ResenaService) {}

  @Get()
  findAll(@Query() dto: QueryResenaDto, @Req() req: UsuarioRequest) {
    return this.resenaService.findAll(dto, req.user?.rol);
  }

  @Get('mi-resena')
  findMine(@Query('negocioId') negocioId: string, @Req() req: UsuarioRequest) {
    return this.resenaService.findMine(negocioId, req.user.id, req.user?.rol);
  }

  @Post()
  create(@Body() dto: CreateResenaDto, @Req() req: UsuarioRequest) {
    return this.resenaService.create(dto, req.user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateResenaDto, @Req() req: UsuarioRequest) {
    return this.resenaService.update(id, dto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.resenaService.remove(id, req.user.id, req.user?.rol);
  }
}
