import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type AccionAuditoria = 'crear' | 'actualizar' | 'eliminar' | 'desactivar';

export interface RegistroAuditoria {
  id: string;
  adminId: string;
  accion: AccionAuditoria | string;
  entidad: string;
  entidadId: string;
  detalle: unknown;
  fecha: string;
}

export interface AuditoriaPage {
  data: RegistroAuditoria[];
  total: number;
  page: number;
  limit: number;
}

export interface AuditoriaQuery {
  page: number;
  limit: number;
  entidad?: string;
  entidadId?: string;
  adminId?: string;
  accion?: AccionAuditoria;
  fechaDesde?: string;
  fechaHasta?: string;
}

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly http = inject(HttpClient);

  getRegistros(query: AuditoriaQuery): Observable<AuditoriaPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);
    if (query.entidad) params = params.set('entidad', query.entidad);
    if (query.entidadId?.trim()) params = params.set('entidadId', query.entidadId.trim());
    if (query.adminId) params = params.set('adminId', query.adminId);
    if (query.accion) params = params.set('accion', query.accion);
    if (query.fechaDesde) params = params.set('fechaDesde', query.fechaDesde);
    if (query.fechaHasta) params = params.set('fechaHasta', query.fechaHasta);
    return this.http.get<AuditoriaPage>(`${environment.apiUrl}/auditoria/log`, { params });
  }
}
