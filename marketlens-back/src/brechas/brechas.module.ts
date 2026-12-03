import { Module } from '@nestjs/common';
import { BrechasController } from './brechas.controller';
import { BrechasService } from './brechas.service';
import { GeoModule } from '../common/geo/geo.module';

@Module({
  imports: [GeoModule],
  controllers: [BrechasController],
  providers: [BrechasService],
  exports: [BrechasService],
})
export class BrechasModule {}
