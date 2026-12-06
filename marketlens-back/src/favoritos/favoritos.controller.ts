import { Controller, Post, Get, Delete, Body, Param, Req } from '@nestjs/common';
import { Request } from 'express';
import { FavoritoService } from './favoritos.service';
import { CreateFavoritoDto } from './dto/create-favorito.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

// Sin PATCH: un favorito es un par usuarioId+negocioId que existe o no existe,
// no tiene campos propios editables. Un PATCH vacío aquí sería código muerto.
@Controller('favoritos')
export class FavoritoController {
  constructor(private readonly favoritoService: FavoritoService) {}

  @Post()
  create(@Body() dto: CreateFavoritoDto, @Req() req: UsuarioRequest) {
    return this.favoritoService.create(req.user.id, dto.negocioId, req.user.rol);
  }

  @Get()
  findAll(@Req() req: UsuarioRequest) {
    return this.favoritoService.findAll(req.user.id);
  }

  @Delete(':negocioId')
  remove(@Param('negocioId') negocioId: string, @Req() req: UsuarioRequest) {
    return this.favoritoService.remove(req.user.id, negocioId);
  }
}
