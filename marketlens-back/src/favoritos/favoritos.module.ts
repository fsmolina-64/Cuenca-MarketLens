import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NegocioModule } from '../negocios/negocios.module';
import { FavoritoService } from './favoritos.service';
import { FavoritoController } from './favoritos.controller';

@Module({
  imports: [NegocioModule],
  controllers: [FavoritoController],
  providers: [FavoritoService, PrismaService],
})
export class FavoritoModule {}
