import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ConsultaPunto } from '../explorar/consulta-punto.service';

export interface ConsultaPuntosFavoritos {
  data: ConsultaPunto[];
  total: number;
  page: number;
  limit: number;
}

@Injectable({ providedIn: 'root' })
export class CompararService {
  private readonly http = inject(HttpClient);

  getPuntosFavoritos(): Observable<ConsultaPuntosFavoritos> {
    const params = new HttpParams()
      .set('esFavorito', 'true')
      .set('page', 1)
      .set('limit', 50);
    return this.http.get<ConsultaPuntosFavoritos>(`${environment.apiUrl}/consultas-punto`, { params });
  }

  getConsulta(id: string): Observable<ConsultaPunto> {
    return this.http.get<ConsultaPunto>(
      `${environment.apiUrl}/consultas-punto/${encodeURIComponent(id)}`,
    );
  }

  crearConsulta(lat: number, lng: number, radioMetros: number): Observable<ConsultaPunto> {
    return this.http.post<ConsultaPunto>(`${environment.apiUrl}/consultas-punto`, {
      lat,
      lng,
      radioMetros,
    });
  }
}
