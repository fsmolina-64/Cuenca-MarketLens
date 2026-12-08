import { Module } from '@nestjs/common';
import { CategoriasController } from './categorias.controller';
import { CategoriaService } from './categorias.service';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  imports: [AuditLogModule],
  controllers: [CategoriasController],
  providers: [CategoriaService],
})
export class CategoriasModule {}

// Nota: PrismaModule es @Global() (confirmado en prisma.module.ts), no se importa aquí.
