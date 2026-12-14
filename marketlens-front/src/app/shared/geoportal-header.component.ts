import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';
import { BusinessDetailModalComponent } from './business-detail-modal.component';
import { NotificationPanelComponent } from './notification-panel.component';
import { NotificacionesService } from './notificaciones.service';
import { ReportarFalloModalComponent } from './reportar-fallo-modal.component';

@Component({
  selector: 'app-geoportal-header',
  standalone: true,
  imports: [RouterLink, NotificationPanelComponent, BusinessDetailModalComponent, ReportarFalloModalComponent],
  template: `
    <header class="geoportal-header">
      <a class="brand" routerLink="/explorar" aria-label="Cuenca MarketLens, explorar">
        <img [src]="images.logoPrincipal" alt="Cuenca MarketLens">
      </a>
      <div class="platform-name">
        <strong>CUENCA MARKETLENS</strong>
        <span>Plataforma geoanalítica de mercado</span>
      </div>
      <div class="header-actions">
        @if (isAdminMode()) {
          <a class="admin-back-button" routerLink="/admin/dashboard">↩ Volver como Administrador</a>
        }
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
        <div class="settings-wrap">
          <button
            class="icon-button"
            type="button"
            aria-label="Configuración"
            aria-haspopup="true"
            [attr.aria-expanded]="settingsOpen()"
            (click)="toggleSettings()"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
          </button>
          @if (settingsOpen()) {
            <div class="settings-dropdown" role="menu">
              @if (isAdminMode()) {
                <a role="menuitem" class="dropdown-item" routerLink="/admin/dashboard" (click)="closeSettings()">
                  <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></svg>
                  Volver como Administrador
                </a>
              }
              <button type="button" role="menuitem" class="dropdown-item danger" (click)="logout()">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
                Cerrar sesión
              </button>
              <button type="button" role="menuitem" class="dropdown-item" (click)="openReportModal()">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4m0 4h.01M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></svg>
                Reportar un fallo
              </button>
              <button type="button" role="menuitem" class="dropdown-item" (click)="openPublicPage('/terminos')">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm7 0v5h5" /></svg>
                Términos y condiciones
              </button>
              <button type="button" role="menuitem" class="dropdown-item" (click)="openPublicPage('/alcance')">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></svg>
                Alcance
              </button>
              <button type="button" role="menuitem" class="dropdown-item" (click)="openPublicPage('/contacto')">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
                Equipo y contacto
              </button>
              <div class="dropdown-item language-item" role="menuitem">
                <svg class="item-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z" /></svg>
                <span>Idioma</span>
                <span class="language-value">Español ▾</span>
              </div>
            </div>
          }
        </div>
      </div>
    </header>
    @if (selectedBusinessId(); as businessId) {
      <app-business-detail-modal
        [businessId]="businessId"
        (closed)="closeBusinessDetail()"
      />
    }
    @if (reportModalOpen()) {
      <app-reportar-fallo-modal
        (closed)="reportModalOpen.set(false)"
        (sent)="reportModalOpen.set(false)"
      />
    }
  `,
  styles: [`
    :host { display: block; position: sticky; top: 0; z-index: 1100; }
    * { box-sizing: border-box; }
    .geoportal-header {
      min-height: 68px;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 8px 18px;
      border-bottom: 1px solid rgba(20, 37, 59, .12);
      background: #faf9f6;
      box-shadow: 0 1px 0 rgba(20,37,59,.04), 0 10px 24px -18px rgba(20,37,59,.35);
    }
    .admin-back-button { display: inline-flex; align-items: center; min-height: 30px; padding: 5px 10px; border-radius: 20px; background: #14253b; color: #faf9f6; font-size: 11px; font-weight: 600; text-decoration: none; white-space: nowrap; }
    .admin-back-button:hover { background: #243b58; }
    .brand { display: flex; width: 52px; height: 48px; align-items: center; flex: 0 0 auto; }
    .brand img { max-width: 100%; max-height: 100%; object-fit: contain; }
    .platform-name { display: flex; flex-direction: column; gap: 3px; }
    .platform-name strong { color: #14253b; font: 700 12px 'IBM Plex Sans', sans-serif; letter-spacing: .045em; }
    .platform-name span { color: #5b5f66; font-size: 10px; }
    .header-actions { display: flex; align-items: center; gap: 10px; margin-left: auto; }
    .role-label { padding: 5px 9px; border: 1px solid #e7e1d3; border-radius: 20px; color: #14253b; font-size: 11px; }
    .icon-button {
      border: 1px solid #d6d1c5;
      border-radius: 4px;
      background: #faf9f6;
      color: #14253b;
      cursor: pointer;
    }
    .notification-wrap { position: relative; display: flex; }
    .settings-wrap { position: relative; display: flex; }
    .icon-button { position: relative; width: 34px; height: 34px; display: grid; place-items: center; }
    .icon-button svg { width: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .notification-badge { position: absolute; top: -5px; right: -6px; min-width: 16px; height: 16px; display: grid; place-items: center; padding: 0 3px; border: 1px solid #faf9f6; border-radius: 9px; background: #b83232; color: #fff; font-size: 8px; font-weight: 700; line-height: 1; }
    .icon-button:hover { background: #e7e1d3; }
    .settings-dropdown { position: absolute; z-index: 1200; top: calc(100% + 8px); right: 0; width: 220px; padding: 6px; border: 1px solid #e7e1d3; border-radius: 8px; background: #faf9f6; box-shadow: 0 12px 32px rgba(20,37,59,.18); }
    .dropdown-item { display: flex; width: 100%; align-items: center; gap: 9px; padding: 9px 10px; border: 0; border-radius: 5px; background: none; color: #1c1c1c; font-size: 12px; text-decoration: none; text-align: left; cursor: pointer; }
    .dropdown-item:hover { background: #f1eee7; }
    .dropdown-item.danger { color: #a7463e; }
    .item-icon { width: 16px; height: 16px; flex: 0 0 auto; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .language-item { justify-content: space-between; cursor: default; }
    .language-item:hover { background: none; }
    .language-value { margin-left: auto; color: #5b5f66; font-size: 11px; }
    @media (min-width: 375px) {
      .geoportal-header { gap: 16px; padding-inline: 20px; }
      .brand { width: 58px; }
    }
    @media (min-width: 768px) {
      .geoportal-header { min-height: 72px; padding-inline: 24px; }
      .brand { width: 65px; height: 52px; }
    }
    @media (min-width: 1280px) { .geoportal-header { padding-inline: 34px; } }
    /* Web (>=768px): el logo y el engranaje viven en el sidebar estilo admin; el header solo conserva plataforma, rol y notificaciones */
    @media (min-width: 768px) {
      .brand { display: none; }
      .settings-wrap { display: none; }
    }
    /* Móvil: "Volver como Administrador" va dentro del menú del engranaje, no en el header */
    @media (max-width: 767px) {
      .admin-back-button { display: none; }
    }
    @media (max-width: 420px) {
      .geoportal-header { gap: 7px; padding-inline: 8px; }
      .brand { width: 38px; }
      .platform-name { min-width: 0; }
      .platform-name strong { font-size: 9px; white-space: nowrap; }
      .platform-name span { display: none; }
      .header-actions { gap: 4px; }
      .role-label { padding: 4px 5px; font-size: 9px; white-space: nowrap; }
      .icon-button { width: 29px; height: 32px; }
      .settings-dropdown { width: 200px; right: -6px; }
      .admin-back-button { font-size: 9px; padding: 4px 7px; }
    }
  `],
})
export class GeoportalHeaderComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NotificacionesService);
  readonly images = IMAGES;
  readonly roleLabel = signal(this.readRole());
  readonly isAdminMode = signal(this.readRole() === 'Administrador');
  readonly unreadCount = toSignal(this.notificaciones.noLeidasCount$, { initialValue: 0 });
  readonly notificationsOpen = signal(false);
  readonly settingsOpen = signal(false);
  readonly reportModalOpen = signal(false);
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
    if (this.settingsOpen()) this.closeSettings();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (this.settingsOpen() && !target?.closest('.settings-wrap')) this.closeSettings();
    if (this.notificationsOpen() && !target?.closest('.notification-wrap')) this.closeNotifications();
  }

  openPublicPage(path: '/terminos' | '/alcance' | '/contacto'): void {
    sessionStorage.setItem('marketlens_return_url', this.router.url);
    this.closeSettings();
    void this.router.navigateByUrl(path);
  }

  toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
    if (this.settingsOpen()) this.closeNotifications();
  }

  closeSettings(): void {
    this.settingsOpen.set(false);
  }

  openReportModal(): void {
    this.closeSettings();
    this.reportModalOpen.set(true);
  }

  toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
    if (this.notificationsOpen()) {
      this.closeSettings();
      this.notificaciones.refresh();
    }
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
    sessionStorage.removeItem('marketlens_return_url');
    this.notificaciones.clear();
    this.notificationsOpen.set(false);
    this.closeSettings();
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
