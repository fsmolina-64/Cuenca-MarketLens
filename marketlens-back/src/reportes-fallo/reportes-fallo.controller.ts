import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  Query,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { ReportesFalloService } from './reportes-fallo.service';
import { CreateReporteFalloDto } from './dto/create-reporte-fallo.dto';
import { UpdateReporteFalloDto } from './dto/update-reporte-fallo.dto';
import { QueryReporteFalloDto } from './dto/query-reporte-fallo.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('reportes-fallo')
export class ReportesFalloController {
  constructor(private readonly reportesFalloService: ReportesFalloService) {}

  @Post()
  create(@Body() dto: CreateReporteFalloDto, @Req() req: UsuarioRequest) {
    return this.reportesFalloService.create(dto, req.user.id);
  }

  @Get()
  @Roles(Rol.ADMIN)
  findAll(@Query() dto: QueryReporteFalloDto, @Req() req: UsuarioRequest) {
    return this.reportesFalloService.findAll(dto, req.user.rol);
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN)
  updateEstado(
    @Param('id') id: string,
    @Body() dto: UpdateReporteFalloDto,
    @Req() req: UsuarioRequest,
  ) {
    return this.reportesFalloService.updateEstado(id, dto, req.user.id);
  }

  @Delete(':id')
  @Roles(Rol.ADMIN)
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.reportesFalloService.remove(id, req.user.id);
  }
}
