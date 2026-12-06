import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type AccionAdmin = 'crear' | 'actualizar' | 'eliminar' | 'desactivar' | string;

export interface ActividadAdmin {
  id: string;
  adminId: string;
  accion: AccionAdmin;
  entidad: string;
  entidadId: string;
  detalle: unknown;
  fecha: string;
}

export interface DashboardResumen {
  conteos: {
    usuariosActivos: number;
    negociosVisibles: number;
    negociosOcultos: number;
    consultasRealizadas: number;
  };
  coberturaDatos: {
    sectoresCensalesCargados: number;
    poblacionTotalCensada: number;
    categoriasTotal: number;
    categoriasConGrupo: number;
    categoriasSinGrupo: number;
  };
  actividadReciente: ActividadAdmin[];
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  getResumen(limitActividad: number): Observable<DashboardResumen> {
    const params = new HttpParams().set('limitActividad', limitActividad);
    return this.http.get<DashboardResumen>(`${environment.apiUrl}/dashboard`, { params });
  }
}
