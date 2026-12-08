import { Module } from '@nestjs/common';
import { SugerenciasNegocioController } from './sugerencias-negocio.controller';
import { SugerenciasNegocioService } from './sugerencias-negocio.service';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  imports: [AuditLogModule],
  controllers: [SugerenciasNegocioController],
  providers: [SugerenciasNegocioService],
})
export class SugerenciasNegocioModule {}
