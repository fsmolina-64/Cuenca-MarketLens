import {
  Controller,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Multer } from 'multer';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '@prisma/client';
import { NegocioFotosService } from './negocio-fotos.service';
import { ReordenarFotosDto } from './dto/reordenar-fotos.dto';

const MAX_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

type UsuarioRequest = Request & { user: { id: string; rol: string } };

function archivoValido(file: Multer.File): boolean {
  return !!file && ALLOWED_MIMES.includes(file.mimetype);
}

@Controller('negocios/:negocioId/fotos')
export class NegocioFotosController {
  constructor(private readonly negocioFotosService: NegocioFotosService) {}

  @Post()
  @Roles(Rol.ADMIN)
  @UseInterceptors(
    FileInterceptor('foto', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_SIZE },
      fileFilter: (req, file, callback) => {
        callback(null, ALLOWED_MIMES.includes(file.mimetype));
      },
    }),
  )
  async subir(
    @Param('negocioId') negocioId: string,
    @UploadedFile() file: Multer.File,
    @Req() req: UsuarioRequest,
  ) {
    if (!archivoValido(file)) {
      throw new BadRequestException(
        'Debes subir una imagen jpg, png o webp de hasta 2MB.',
      );
    }
    return this.negocioFotosService.subirFoto(negocioId, file, req.user.id);
  }

  @Patch('reordenar')
  @Roles(Rol.ADMIN)
  async reordenar(
    @Param('negocioId') negocioId: string,
    @Body() dto: ReordenarFotosDto,
    @Req() req: UsuarioRequest,
  ) {
    return this.negocioFotosService.reordenarFotos(negocioId, dto, req.user.id);
  }

  @Patch(':fotoId')
  @Roles(Rol.ADMIN)
  @UseInterceptors(
    FileInterceptor('foto', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_SIZE },
      fileFilter: (req, file, callback) => {
        callback(null, ALLOWED_MIMES.includes(file.mimetype));
      },
    }),
  )
  async reemplazar(
    @Param('fotoId') fotoId: string,
    @UploadedFile() file: Multer.File,
    @Req() req: UsuarioRequest,
  ) {
    if (!archivoValido(file)) {
      throw new BadRequestException(
        'Debes subir una imagen jpg, png o webp de hasta 2MB.',
      );
    }
    return this.negocioFotosService.reemplazarFoto(fotoId, file, req.user.id);
  }

  @Delete(':fotoId')
  @Roles(Rol.ADMIN)
  async eliminar(
    @Param('fotoId') fotoId: string,
    @Req() req: UsuarioRequest,
  ) {
    return this.negocioFotosService.eliminarFoto(fotoId, req.user.id);
  }
}
