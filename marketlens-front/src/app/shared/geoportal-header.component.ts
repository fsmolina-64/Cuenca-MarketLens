import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';
import { BusinessDetailModalComponent } from './business-detail-modal.component';
import { NotificationPanelComponent } from './notification-panel.component';
import { NotificacionesService } from './notificaciones.service';

@Component({
  selector: 'app-geoportal-header',
  standalone: true,
  imports: [RouterLink, NotificationPanelComponent, BusinessDetailModalComponent],
  template: `
    <header class="geoportal-header">
      <a class="brand" routerLink="/" aria-label="Cuenca MarketLens, inicio">
        <img [src]="images.logoPrincipal" alt="Cuenca MarketLens">
      </a>
      <div class="platform-name">
        <strong>CUENCA MARKETLENS</strong>
        <span>Plataforma geoanalítica de mercado</span>
      </div>
      <div class="header-actions">
        <span class="role-label">{{ roleLabel() }}</span>
        <div class="notification-wrap">
          <button
            class="icon-button"
            type="button"
            aria-label="Notificaciones"
            aria-controls="notifications-panel"
            [attr.aria-expanded]="notificationsOpen()"
            (click)="toggleNotifications()"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            @if (unreadCount() > 0) {
              <span class="notification-badge" aria-label="Notificaciones sin leer">{{ unreadCount() > 99 ? '99+' : unreadCount() }}</span>
            }
          </button>
          @if (notificationsOpen()) {
            <app-notification-panel
              (closed)="closeNotifications()"
              (openBusiness)="openBusinessDetail($event)"
            />
          }
        </div>
        <button class="logout-button" type="button" (click)="logout()">Cerrar sesión</button>
      </div>
    </header>
    @if (selectedBusinessId(); as businessId) {
      <app-business-detail-modal
        [businessId]="businessId"
        (closed)="closeBusinessDetail()"
      />
    }
  `,
  styles: [`
    :host { display: block; position: relative; z-index: 1100; }
    * { box-sizing: border-box; }
    .geoportal-header {
      min-height: 68px;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 8px 18px;
      border-bottom: 1px solid rgba(20, 37, 59, .12);
      background: #faf9f6;
    }
    .brand { display: flex; width: 52px; height: 48px; align-items: center; flex: 0 0 auto; }
    .brand img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .platform-name { display: flex; flex-direction: column; gap: 3px; }
    .platform-name strong { color: #14253b; font: 700 12px 'IBM Plex Sans', sans-serif; letter-spacing: .045em; }
    .platform-name span { color: #5b5f66; font-size: 10px; }
    .header-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
    .role-label { padding: 5px 9px; border: 1px solid #e7e1d3; border-radius: 20px; color: #14253b; font-size: 11px; }
    .icon-button, .logout-button {
      border: 1px solid #d6d1c5;
      border-radius: 4px;
      background: #faf9f6;
      color: #14253b;
      cursor: pointer;
    }
    .notification-wrap { position: relative; display: flex; }
    .icon-button { position: relative; width: 34px; height: 34px; display: grid; place-items: center; }
    .icon-button svg { width: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .notification-badge { position: absolute; top: -5px; right: -6px; min-width: 16px; height: 16px; display: grid; place-items: center; padding: 0 3px; border: 1px solid #faf9f6; border-radius: 9px; background: #b83232; color: #fff; font-size: 8px; font-weight: 700; line-height: 1; }
    .logout-button { min-height: 34px; padding: 0 10px; font-size: 11px; }
    .logout-button:hover, .icon-button:hover { background: #e7e1d3; }
    @media (min-width: 375px) {
      .geoportal-header { gap: 16px; padding-inline: 20px; }
      .brand { width: 58px; }
    }
    @media (min-width: 768px) {
      .geoportal-header { min-height: 72px; padding-inline: 24px; }
      .brand { width: 65px; height: 52px; }
    }
    @media (min-width: 1280px) { .geoportal-header { padding-inline: 34px; } }
    @media (max-width: 420px) {
      .geoportal-header { gap: 7px; padding-inline: 8px; }
      .brand { width: 38px; }
      .platform-name { min-width: 0; }
      .platform-name strong { font-size: 9px; white-space: nowrap; }
      .platform-name span { display: none; }
      .header-actions { gap: 4px; }
      .role-label { padding: 4px 5px; font-size: 9px; white-space: nowrap; }
      .icon-button { width: 29px; height: 32px; }
      .logout-button { padding-inline: 6px; font-size: 9px; white-space: nowrap; }
    }
  `],
})
export class GeoportalHeaderComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NotificacionesService);
  readonly images = IMAGES;
  readonly roleLabel = signal(this.readRole());
  readonly unreadCount = toSignal(this.notificaciones.noLeidasCount$, { initialValue: 0 });
  readonly notificationsOpen = signal(false);
  readonly selectedBusinessId = signal<string | null>(null);

  ngOnInit(): void {
    this.notificaciones.startPolling();
  }

  ngOnDestroy(): void {
    this.notificaciones.stopPolling();
  }

  @HostListener('document:keydown.escape')
  closeNotificationsOnEscape(): void {
    if (this.notificationsOpen()) this.closeNotifications();
  }

  toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
    if (this.notificationsOpen()) this.notificaciones.refresh();
  }

  closeNotifications(): void {
    this.notificationsOpen.set(false);
  }

  openBusinessDetail(businessId: string): void {
    this.closeNotifications();
    this.selectedBusinessId.set(businessId);
  }

  closeBusinessDetail(): void {
    this.selectedBusinessId.set(null);
  }

  logout(): void {
    localStorage.removeItem('marketlens_token');
    localStorage.removeItem('marketlens_usuario');
    this.notificaciones.clear();
    this.notificationsOpen.set(false);
    this.selectedBusinessId.set(null);
    void this.router.navigate(['/login']);
  }

  private readRole(): string {
    const storedUser = localStorage.getItem('marketlens_usuario');
    if (!storedUser) return 'Usuario';
    try {
      const user = JSON.parse(storedUser) as { rol?: string };
      return user.rol === 'ADMIN' ? 'Administrador' : 'Usuario';
    } catch {
      return 'Usuario';
    }
  }
}
