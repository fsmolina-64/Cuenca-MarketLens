import { Module } from '@nestjs/common';
import { NegocioController } from './negocios.controller';
import { NegocioService } from './negocios.service';
import { GeoModule } from '../common/geo/geo.module';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  imports: [GeoModule, AuditLogModule],
  controllers: [NegocioController],
  providers: [NegocioService],
  exports: [NegocioService],
})
export class NegocioModule {}
