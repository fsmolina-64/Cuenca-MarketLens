import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Resena {
  id: string;
  calificacion: number;
  comentario: string | null;
  createdAt: string;
  updatedAt: string;
  usuario: {
    id: string;
    username: string;
    fotoPerfil: string | null;
  } | null;
}

export interface ResenasPage {
  data: Resena[];
  total: number;
  page: number;
  limit: number;
}

export interface CrearResena {
  negocioId: string;
  calificacion: number;
  comentario?: string;
}

export interface ActualizarResena {
  calificacion?: number;
  comentario?: string;
}

@Injectable({ providedIn: 'root' })
export class ResenasService {
  private readonly http = inject(HttpClient);

  getResenas(negocioId: string, page = 1, limit = 20): Observable<ResenasPage> {
    const params = new HttpParams().set('negocioId', negocioId).set('page', page).set('limit', limit);
    return this.http.get<ResenasPage>(`${environment.apiUrl}/resenas`, { params });
  }

  getMiResena(negocioId: string): Observable<Resena> {
    const params = new HttpParams().set('negocioId', negocioId);
    return this.http.get<Resena>(`${environment.apiUrl}/resenas/mi-resena`, { params });
  }

  createResena(datos: CrearResena): Observable<Resena> {
    return this.http.post<Resena>(`${environment.apiUrl}/resenas`, datos);
  }

  updateResena(id: string, datos: ActualizarResena): Observable<Resena> {
    return this.http.patch<Resena>(`${environment.apiUrl}/resenas/${encodeURIComponent(id)}`, datos);
  }

  deleteResena(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/resenas/${encodeURIComponent(id)}`);
  }
}
