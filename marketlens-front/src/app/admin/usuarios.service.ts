import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export type RolUsuario = 'ADMIN' | 'USUARIO';

export interface UsuarioAdmin {
  id: string;
  email: string;
  username: string;
  rol: RolUsuario;
  activo: boolean;
  fotoPerfil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsuariosPage {
  data: UsuarioAdmin[];
  total: number;
  page: number;
  limit: number;
}

export interface UsuariosQuery {
  page: number;
  limit: number;
  rol?: RolUsuario;
  activo?: boolean;
  search?: string;
}

export interface UsuarioUpdate {
  username?: string;
  email?: string;
  rol?: RolUsuario;
  activo?: boolean;
}

export type UsuarioUpdateResponse = Pick<UsuarioAdmin, 'id' | 'email' | 'username' | 'rol' | 'activo'> &
  Partial<Pick<UsuarioAdmin, 'fotoPerfil' | 'createdAt' | 'updatedAt'>>;

export interface UsuarioImportResult {
  email: string | null;
  username: string | null;
  rol?: RolUsuario;
  status: 'creado' | 'actualizado' | 'error';
  password?: string;
  error?: string;
}

export interface UsuarioImportResponse {
  total: number;
  resultados: UsuarioImportResult[];
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/usuarios`;

  getUsuarios(query: UsuariosQuery): Observable<UsuariosPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);
    if (query.rol) params = params.set('rol', query.rol);
    if (query.activo !== undefined) params = params.set('activo', query.activo);
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    return this.http.get<UsuariosPage>(this.url, { params });
  }

  updateUsuario(id: string, datos: UsuarioUpdate): Observable<UsuarioUpdateResponse> {
    return this.http.patch<UsuarioUpdateResponse>(`${this.url}/${encodeURIComponent(id)}`, datos);
  }

  crearUsuario(payload: { email: string; username: string; password: string; rol?: RolUsuario }): Observable<UsuarioAdmin> {
    return this.http.post<UsuarioAdmin>(this.url, payload);
  }

  exportarCSV(): Observable<Blob> {
    return this.http.get(`${this.url}/csv-export`, { responseType: 'blob' });
  }

  importarCSV(file: File): Observable<UsuarioImportResponse> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<UsuarioImportResponse>(`${this.url}/csv-import`, body);
  }
}
