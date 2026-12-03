import { Module } from '@nestjs/common';
import { AuditoriaModule } from '../auditoria/auditoria.module';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [AuditoriaModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
