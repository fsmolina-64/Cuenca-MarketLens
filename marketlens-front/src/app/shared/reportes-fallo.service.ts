import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type TipoFallo = 'ERROR_DATOS' | 'FALLA_TECNICA' | 'PROBLEMA_DISENO' | 'OTRO';
export type EstadoReporte = 'PENDIENTE' | 'RESUELTO';

export interface CreateReporteFalloPayload {
  tipo: TipoFallo;
  descripcion: string;
}

export interface ReporteFallo {
  id: string;
  tipo: TipoFallo;
  descripcion: string;
  estado: EstadoReporte;
  createdAt: string;
  usuario: { id: string; username: string };
}

export interface ReportesFalloPage {
  data: ReporteFallo[];
  total: number;
  page: number;
  limit: number;
}

@Injectable({ providedIn: 'root' })
export class ReportesFalloService {
  private readonly http = inject(HttpClient);

  crearReporte(payload: CreateReporteFalloPayload): Observable<unknown> {
    return this.http.post(`${environment.apiUrl}/reportes-fallo`, payload);
  }

  getReportes(estado?: EstadoReporte): Observable<ReportesFalloPage> {
    let params = new HttpParams();
    if (estado) params = params.set('estado', estado);
    return this.http.get<ReportesFalloPage>(`${environment.apiUrl}/reportes-fallo`, { params });
  }

  marcarResuelto(id: string): Observable<ReporteFallo> {
    return this.http.patch<ReporteFallo>(
      `${environment.apiUrl}/reportes-fallo/${encodeURIComponent(id)}/estado`,
      { estado: 'RESUELTO' },
    );
  }

  eliminarReporte(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/reportes-fallo/${encodeURIComponent(id)}`,
    );
  }
}
