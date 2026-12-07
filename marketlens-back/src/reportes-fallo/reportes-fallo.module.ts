import { Module } from '@nestjs/common';
import { ReportesFalloController } from './reportes-fallo.controller';
import { ReportesFalloService } from './reportes-fallo.service';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  imports: [AuditLogModule],
  controllers: [ReportesFalloController],
  providers: [ReportesFalloService],
})
export class ReportesFalloModule {}
