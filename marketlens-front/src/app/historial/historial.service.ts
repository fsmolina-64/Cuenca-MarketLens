import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ConsultaPunto } from '../explorar/consulta-punto.service';

export interface HistorialPage {
  data: ConsultaPunto[];
  total: number;
  page: number;
  limit: number;
}

export interface FavoritoNegocio {
  id: string;
  usuarioId: string;
  negocioId: string;
  createdAt: string;
  negocio: {
    id: string;
    nombre: string;
    descripcion: string | null;
    direccion: string | null;
    fuente: string;
    categoria: {
      id: string;
      nombre: string;
      tipo: string;
    };
  };
}

@Injectable({ providedIn: 'root' })
export class HistorialService {
  private readonly http = inject(HttpClient);

  getConsultas(page: number, limit: number): Observable<HistorialPage> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<HistorialPage>(`${environment.apiUrl}/consultas-punto`, { params });
  }

  updateConsultaFavorite(id: string, esFavorito: boolean) {
    return this.http.patch<{ id: string; esFavorito: boolean; fecha: string }>(
      `${environment.apiUrl}/consultas-punto/${encodeURIComponent(id)}`,
      { esFavorito },
    );
  }

  deleteConsulta(id: string) {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/consultas-punto/${encodeURIComponent(id)}`,
    );
  }

  getFavoritos(): Observable<FavoritoNegocio[]> {
    return this.http.get<FavoritoNegocio[]>(`${environment.apiUrl}/favoritos`);
  }

  createFavorito(negocioId: string) {
    return this.http.post<{ id: string; usuarioId: string; negocioId: string; createdAt: string }>(
      `${environment.apiUrl}/favoritos`,
      { negocioId },
    );
  }

  deleteFavorito(negocioId: string) {
    return this.http.delete<{ message: string }>(
      `${environment.apiUrl}/favoritos/${encodeURIComponent(negocioId)}`,
    );
  }
}
