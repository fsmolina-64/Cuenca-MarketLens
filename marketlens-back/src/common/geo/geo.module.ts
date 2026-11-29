import { Module } from '@nestjs/common';
import { GeoService } from './geo.service';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  providers: [GeoService, PrismaService],
  exports: [GeoService, PrismaService],
})
export class GeoModule {}
