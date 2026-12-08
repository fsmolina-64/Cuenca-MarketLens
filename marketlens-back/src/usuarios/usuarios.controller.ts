import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  Query,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import { Request } from 'express';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { UsuariosService } from './usuarios.service';
import { QueryUsuarioDto } from './dto/query-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { FileInterceptor } from '@nestjs/platform-express';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Roles(Rol.ADMIN)
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  create(@Body() dto: CreateUsuarioDto, @Req() req: UsuarioRequest) {
    return this.usuariosService.create(dto, req.user.id);
  }

  @Get()
  findAll(@Query() dto: QueryUsuarioDto) {
    return this.usuariosService.findAll(dto);
  }

  @Get('csv-export')
  async exportCSV(@Res() res: Response) {
    const csv = await this.usuariosService.exportCSV();
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="usuarios_export.csv"',
    });
    res.send(csv);
  }

  @Post('csv-import')
  @UseInterceptors(FileInterceptor('file'))
  async importCSV(@UploadedFile() file: any, @Req() req: UsuarioRequest) {
    return this.usuariosService.importCSV(file.buffer, req.user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usuariosService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUsuarioDto, @Req() req: UsuarioRequest) {
    return this.usuariosService.update(id, dto, req.user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.usuariosService.remove(id, req.user.id);
  }
}
