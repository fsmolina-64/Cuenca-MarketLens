import { Module } from '@nestjs/common';
import { ConsultasPuntoController } from './consultas-punto.controller';
import { ConsultasPuntoService } from './consultas-punto.service';
import { PrismaService } from '../prisma/prisma.service';
import { GeoModule } from '../common/geo/geo.module';
import { NegocioModule } from '../negocios/negocios.module';
import { BrechasModule } from '../brechas/brechas.module';

@Module({
  imports: [GeoModule, NegocioModule, BrechasModule],
  controllers: [ConsultasPuntoController],
  providers: [ConsultasPuntoService, PrismaService],
})
export class ConsultasPuntoModule {}
