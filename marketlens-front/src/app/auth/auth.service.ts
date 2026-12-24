import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, switchMap, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  usuario: { id: string; email: string; username: string; rol: string };
}

export interface RegistroDatos { username: string; email: string; password: string; }
export interface RegistroRespuesta { id: string; email: string; username: string; rol: 'USUARIO'; }
export interface ResetPasswordResponse { mensaje: string; }

export interface UsuarioPerfil {
  id: string;
  email: string;
  username: string;
  rol: string;
  activo: boolean;
  fotoPerfil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActualizarPerfil {
  username?: string;
  email?: string;
  fotoPerfil?: string | null;
}

export interface CambiarContrasena {
  currentPassword: string;
  newPassword: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  estaAutenticado(): boolean {
    return !!localStorage.getItem('marketlens_token');
  }

  login(credentials: LoginCredentials) {
    return this.loginAt('/auth/login', credentials);
  }

  loginAdmin(credentials: LoginCredentials) {
    return this.loginAt('/auth/admin/login', credentials);
  }

  private loginAt(path: string, credentials: LoginCredentials) {
    return this.http.post<AuthResponse>(`${environment.apiUrl}${path}`, credentials).pipe(
      tap((respuesta) => this.guardarSesion(respuesta)),
    );
  }

  private guardarSesion({ accessToken, usuario }: AuthResponse): void {
    localStorage.setItem('marketlens_token', accessToken);
    localStorage.setItem('marketlens_usuario', JSON.stringify({ id: usuario.id, rol: usuario.rol }));
  }

  registro(datos: RegistroDatos): Observable<AuthResponse> {
    return this.http.post<AuthResponse | RegistroRespuesta>(`${environment.apiUrl}/auth/registro`, datos).pipe(
      switchMap((respuesta) => 'accessToken' in respuesta
        ? of(respuesta).pipe(tap((sesion) => this.guardarSesion(sesion)))
        : this.login({ email: datos.email, password: datos.password })),
    );
  }

  solicitarRecuperacion(email: string): Observable<{ mensaje: string; token?: string }> {
    return this.http.post<{ mensaje: string; token?: string }>(`${environment.apiUrl}/auth/forgot-password`, { email });
  }

  restablecerContrasena(token: string, nuevaPassword: string): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>(`${environment.apiUrl}/auth/reset-password`, { token, newPassword: nuevaPassword });
  }

  obtenerPerfil(): Observable<UsuarioPerfil> {
    return this.http.get<UsuarioPerfil>(`${environment.apiUrl}/auth/me`);
  }

  actualizarPerfil(datos: ActualizarPerfil): Observable<UsuarioPerfil> {
    return this.http.patch<UsuarioPerfil>(`${environment.apiUrl}/auth/me`, datos);
  }

  cambiarContrasena(datos: CambiarContrasena): Observable<ResetPasswordResponse> {
    return this.http.patch<ResetPasswordResponse>(`${environment.apiUrl}/auth/me/password`, datos);
  }

  subirFotoPerfil(archivo: File): Observable<UsuarioPerfil> {
    const formData = new FormData();
    formData.append('foto', archivo);
    return this.http.post<UsuarioPerfil>(`${environment.apiUrl}/auth/me/avatar`, formData);
  }
}
