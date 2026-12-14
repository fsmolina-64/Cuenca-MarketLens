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

export interface CategoriaAdmin extends CategoriaNegocio {
  grupo: string | null;
  activo: boolean;
  negociosAsignados: number;
}

export interface CategoriaWrite {
  nombre: string;
  tipo: TipoNegocio;
  grupo?: string | null;
  activo?: boolean;
}

export interface NegocioFoto {
  id: string;
  url: string;
  orden: number;
}

export interface Negocio {
  id: string;
  nombre: string;
  categoria: CategoriaNegocio;
  fotos: NegocioFoto[];
  descripcion: string | null;
  telefono: string | null;
  whatsapp: string | null;
  facebook: string | null;
  instagram: string | null;
  sitioWeb: string | null;
  calificacionPromedio: number | null;
  totalResenas: number;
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
  oculto?: boolean;
}

export interface NegocioWrite {
  nombre: string;
  categoriaId: string;
  lat: number;
  lng: number;
  descripcion?: string | null;
  direccion?: string | null;
  oculto?: boolean;
}

@Injectable({ providedIn: 'root' })
export class DirectorioService {
  private readonly http = inject(HttpClient);

  getCategorias(): Observable<CategoriaNegocio[]> {
    return this.http.get<CategoriaNegocio[]>(`${environment.apiUrl}/categorias`);
  }

  getCategoriasAdmin(): Observable<CategoriaAdmin[]> {
    return this.http.get<CategoriaAdmin[]>(`${environment.apiUrl}/categorias`);
  }

  createCategoria(payload: CategoriaWrite): Observable<CategoriaAdmin> {
    return this.http.post<CategoriaAdmin>(`${environment.apiUrl}/categorias`, payload);
  }

  updateCategoria(id: string, payload: Partial<CategoriaWrite>): Observable<CategoriaAdmin> {
    return this.http.patch<CategoriaAdmin>(`${environment.apiUrl}/categorias/${encodeURIComponent(id)}`, payload);
  }

  deleteCategoria(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/categorias/${encodeURIComponent(id)}`);
  }

  getNegocios(query: NegociosQuery): Observable<NegociosPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);
    if (query.categoriaId) params = params.set('categoriaId', query.categoriaId);
    if (query.fuente) params = params.set('fuente', query.fuente);
    if (query.oculto !== undefined) params = params.set('oculto', query.oculto);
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

  createNegocio(datos: NegocioWrite): Observable<Negocio> {
    const { oculto, ...payload } = datos;
    return this.http.post<Negocio>(`${environment.apiUrl}/negocios`, payload);
  }

  updateNegocio(id: string, datos: Partial<NegocioWrite>): Observable<Negocio> {
    return this.http.patch<Negocio>(`${environment.apiUrl}/negocios/${encodeURIComponent(id)}`, datos);
  }

  deleteNegocio(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/negocios/${encodeURIComponent(id)}`);
  }

  subirFotoNegocio(negocioId: string, archivo: File): Observable<NegocioFoto & { negocioId: string; storagePath?: string }> {
    const formData = new FormData();
    formData.append('foto', archivo);
    return this.http.post<NegocioFoto & { negocioId: string; storagePath?: string }>(
      `${environment.apiUrl}/negocios/${encodeURIComponent(negocioId)}/fotos`,
      formData,
    );
  }

  eliminarFotoNegocio(negocioId: string, fotoId: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/negocios/${encodeURIComponent(negocioId)}/fotos/${encodeURIComponent(fotoId)}`,
    );
  }

  reordenarFotosNegocio(negocioId: string, ordenIds: string[]): Observable<NegocioFoto[]> {
    return this.http.patch<NegocioFoto[]>(
      `${environment.apiUrl}/negocios/${encodeURIComponent(negocioId)}/fotos/reordenar`,
      { ordenIds },
    );
  }
}
