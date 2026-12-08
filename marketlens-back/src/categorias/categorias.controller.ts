import { Controller, Post, Get, Patch, Delete, Body, Param, Req } from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { CategoriaService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriaService: CategoriaService) {}

  @Get()
  findAll(@Req() req: UsuarioRequest) {
    return this.categoriaService.findAll(req.user?.rol);
  }

  @Roles(Rol.ADMIN)
  @Post()
  create(@Body() dto: CreateCategoriaDto, @Req() req: UsuarioRequest) {
    return this.categoriaService.create(dto, req.user.id);
  }

  @Roles(Rol.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCategoriaDto, @Req() req: UsuarioRequest) {
    return this.categoriaService.update(id, dto, req.user.id);
  }

  @Roles(Rol.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.categoriaService.remove(id, req.user.id);
  }
}
