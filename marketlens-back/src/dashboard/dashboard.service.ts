import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { QueryDashboardDto } from './dto/query-dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  async obtenerResumen(dto: QueryDashboardDto) {
    const limitActividad = Math.min(Math.max(dto.limitActividad ?? 10, 1), 50);

    const [
      usuariosActivos,
      negociosVisibles,
      negociosOcultos,
      consultasRealizadas,
      sectoresCensales,
      categoriasTotal,
      categoriasConGrupo,
      poblacionAgregada,
    ] = await Promise.all([
      this.prisma.usuario.count({ where: { activo: true } }),
      this.prisma.negocio.count({ where: { oculto: false } }),
      this.prisma.negocio.count({ where: { oculto: true } }),
      this.prisma.consultaPunto.count(),
      this.prisma.sectorCensal.count(),
      this.prisma.categoria.count(),
      this.prisma.categoria.count({ where: { grupo: { not: null } } }),
      this.prisma.sectorCensal.aggregate({ _sum: { poblacionTotal: true } }),
    ]);

    // Reutiliza AuditoriaService.findAll() en vez de duplicar la query de audit_log.
    const actividadReciente = await this.auditoriaService.findAll({
      page: 1,
      limit: limitActividad,
    });

    return {
      conteos: {
        usuariosActivos,
        negociosVisibles,
        negociosOcultos,
        consultasRealizadas,
      },
      coberturaDatos: {
        sectoresCensalesCargados: sectoresCensales,
        poblacionTotalCensada: poblacionAgregada._sum.poblacionTotal ?? 0,
        categoriasTotal,
        categoriasConGrupo,
        categoriasSinGrupo: categoriasTotal - categoriasConGrupo,
      },
      actividadReciente: actividadReciente.data,
    };
  }
}
