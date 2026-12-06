import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ConsultasPuntoService } from './consultas-punto.service';
import { CreateConsultaPuntoDto } from './dto/create-consulta-punto.dto';
import { UpdateConsultaPuntoDto } from './dto/update-consulta-punto.dto';
import { QueryConsultaPuntoDto } from './dto/query-consulta-punto.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('consultas-punto')
export class ConsultasPuntoController {
  constructor(private readonly consultasPuntoService: ConsultasPuntoService) {}

  @Post()
  create(@Body() dto: CreateConsultaPuntoDto, @Req() req: UsuarioRequest) {
    return this.consultasPuntoService.create(dto, req.user.id, req.user.rol);
  }

  @Get()
  findAll(@Req() req: UsuarioRequest, @Query() dto: QueryConsultaPuntoDto) {
    return this.consultasPuntoService.findAll(req.user.id, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.consultasPuntoService.findOne(id, req.user.id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateConsultaPuntoDto,
    @Req() req: UsuarioRequest,
  ) {
    return this.consultasPuntoService.update(id, req.user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: UsuarioRequest) {
    return this.consultasPuntoService.remove(id, req.user.id);
  }
}
