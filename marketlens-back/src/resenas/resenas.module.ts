import { Module } from '@nestjs/common';
import { ResenasController } from './resenas.controller';
import { ResenaService } from './resenas.service';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  imports: [AuditLogModule],
  controllers: [ResenasController],
  providers: [ResenaService],
})
export class ResenasModule {}

// Nota: PrismaModule es @Global() (confirmado en prisma.module.ts), no se importa aquí.
