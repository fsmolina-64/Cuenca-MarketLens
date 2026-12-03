import { Module } from '@nestjs/common';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogModule } from '../common/audit/audit-log.module';

@Module({
  controllers: [UsuariosController],
  providers: [UsuariosService, PrismaService],
  imports: [AuditLogModule],
  exports: [UsuariosService],
})
export class UsuariosModule {}
