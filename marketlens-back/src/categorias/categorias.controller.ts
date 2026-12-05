import { Controller, Get } from '@nestjs/common';
import { CategoriaService } from './categorias.service';

@Controller('categorias')
export class CategoriasController {
  constructor(private readonly categoriaService: CategoriaService) {}

  @Get()
  findAll() {
    return this.categoriaService.findAll();
  }
}
