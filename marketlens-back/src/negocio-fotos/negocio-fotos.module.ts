import { Module } from '@nestjs/common';
import { NegocioFotosController } from './negocio-fotos.controller';
import { NegocioFotosService } from './negocio-fotos.service';
import { AuditLogModule } from '../common/audit/audit-log.module';
import { SupabaseStorageModule } from '../common/supabase-storage/supabase-storage.module';

@Module({
  imports: [AuditLogModule, SupabaseStorageModule],
  controllers: [NegocioFotosController],
  providers: [NegocioFotosService],
})
export class NegocioFotosModule {}
