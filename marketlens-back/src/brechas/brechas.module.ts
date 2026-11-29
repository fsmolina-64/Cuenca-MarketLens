import { Module } from '@nestjs/common';
import { BrechasController } from './brechas.controller';
import { BrechasService } from './brechas.service';
import { PrismaService } from '../prisma/prisma.service';
import { GeoModule } from '../common/geo/geo.module';

@Module({
  imports: [GeoModule],
  controllers: [BrechasController],
  providers: [BrechasService, PrismaService],
  exports: [BrechasService],
})
export class BrechasModule {}
