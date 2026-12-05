import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type TipoNegocio = 'COMERCIO' | 'SERVICIO';
export type FuenteNegocio = 'LEVANTAMIENTO' | 'OSM';

export interface CategoriaNegocio {
  id: string;
  nombre: string;
  tipo: TipoNegocio;
}

export interface Negocio {
  id: string;
  nombre: string;
  categoria: CategoriaNegocio;
  descripcion: string | null;
  lat: number;
  lng: number;
  direccion: string | null;
  oculto: boolean;
  fuente: FuenteNegocio;
  creadoPorId: string;
  createdAt: string;
  updatedAt: string;
}

export interface NegociosPage {
  data: Negocio[];
  total: number;
  page: number;
  limit: number;
}

export interface NegociosQuery {
  page: number;
  limit: number;
  categoriaId?: string;
  fuente?: FuenteNegocio;
  lat?: number;
  lng?: number;
  radioMetros?: number;
}

@Injectable({ providedIn: 'root' })
export class DirectorioService {
  private readonly http = inject(HttpClient);

  getCategorias(): Observable<CategoriaNegocio[]> {
    return this.http.get<CategoriaNegocio[]>(`${environment.apiUrl}/categorias`);
  }

  getNegocios(query: NegociosQuery): Observable<NegociosPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);
    if (query.categoriaId) params = params.set('categoriaId', query.categoriaId);
    if (query.fuente) params = params.set('fuente', query.fuente);
    if (query.lat !== undefined && query.lng !== undefined && query.radioMetros !== undefined) {
      params = params
        .set('lat', query.lat)
        .set('lng', query.lng)
        .set('radioMetros', query.radioMetros);
    }
    return this.http.get<NegociosPage>(`${environment.apiUrl}/negocios`, { params });
  }

  getNegocio(id: string): Observable<Negocio> {
    return this.http.get<Negocio>(`${environment.apiUrl}/negocios/${encodeURIComponent(id)}`);
  }
}
