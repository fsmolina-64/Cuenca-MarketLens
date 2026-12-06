import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, EMPTY, Observable, Subject, Subscription, catchError, distinctUntilChanged, exhaustMap, finalize, map, merge, of, tap, throwError, timer } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Notificacion {
  id: string;
  usuarioId: string;
  negocioId: string | null;
  mensaje: string;
  tipo: string;
  leido: boolean;
  fecha: string;
}

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly refreshRequests = new Subject<void>();
  private readonly notificationsSubject = new BehaviorSubject<Notificacion[]>([]);
  private readonly loadingSubject = new BehaviorSubject(false);
  private readonly loadedSubject = new BehaviorSubject(false);
  private readonly errorSubject = new BehaviorSubject<string | null>(null);
  private cacheVersion = 0;
  private pollingClients = 0;
  private pollingSubscription?: Subscription;

  readonly notificaciones$: Observable<Notificacion[]> = this.notificationsSubject.asObservable();
  readonly noLeidasCount$: Observable<number> = this.notificaciones$.pipe(
    map((items) => items.filter((item) => !item.leido).length),
    distinctUntilChanged(),
  );
  readonly loading$ = this.loadingSubject.asObservable();
  readonly loaded$ = this.loadedSubject.asObservable();
  readonly error$ = this.errorSubject.asObservable();

  startPolling(): void {
    this.pollingClients += 1;
    if (this.pollingSubscription) return;

    this.pollingSubscription = merge(timer(0, 60_000), this.refreshRequests)
      .pipe(
        exhaustMap(() => {
          const requestVersion = this.cacheVersion;
          this.loadingSubject.next(true);
          this.errorSubject.next(null);
          return this.http.get<Notificacion[]>(`${environment.apiUrl}/notificaciones`).pipe(
            tap((items) => {
              if (requestVersion === this.cacheVersion) {
                this.notificationsSubject.next(items);
                this.loadedSubject.next(true);
              }
            }),
            catchError((error: HttpErrorResponse) => {
              if (requestVersion === this.cacheVersion) {
                this.loadedSubject.next(true);
                this.errorSubject.next(this.getErrorMessage(error));
              }
              return EMPTY;
            }),
            finalize(() => {
              if (requestVersion === this.cacheVersion) this.loadingSubject.next(false);
            }),
          );
        }),
      )
      .subscribe();
  }

  stopPolling(): void {
    this.pollingClients = Math.max(0, this.pollingClients - 1);
    if (this.pollingClients) return;
    this.pollingSubscription?.unsubscribe();
    this.pollingSubscription = undefined;
    this.clear();
  }

  refresh(): void {
    this.refreshRequests.next();
  }

  clear(): void {
    this.cacheVersion += 1;
    this.notificationsSubject.next([]);
    this.loadingSubject.next(false);
    this.loadedSubject.next(false);
    this.errorSubject.next(null);
  }

  markAsRead(id: string): Observable<Notificacion> {
    const previous = this.notificationsSubject.value.find((item) => item.id === id);
    if (!previous) {
      return throwError(() => new Error('La notificación ya no está disponible.'));
    }
    if (previous.leido) return of(previous);

    const requestVersion = this.cacheVersion;
    let persisted = false;
    this.replaceNotification(id, { ...previous, leido: true });
    this.errorSubject.next(null);
    return this.http.patch<Notificacion>(`${environment.apiUrl}/notificaciones/${encodeURIComponent(id)}`, {
      leido: true,
    }).pipe(
      tap((updated) => {
        if (requestVersion !== this.cacheVersion) return;
        persisted = true;
        this.replaceNotification(id, updated);
      }),
      catchError((error: HttpErrorResponse) => {
        if (requestVersion === this.cacheVersion) {
          this.replaceNotification(id, previous);
          this.errorSubject.next(this.getErrorMessage(error));
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (!persisted && requestVersion === this.cacheVersion) {
          this.replaceNotification(id, previous);
        }
      }),
    );
  }

  private replaceNotification(id: string, updated: Notificacion): void {
    this.notificationsSubject.next(
      this.notificationsSubject.value.map((item) => item.id === id ? updated : item),
    );
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión para ver tus notificaciones.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudieron cargar o actualizar las notificaciones.';
  }
}
