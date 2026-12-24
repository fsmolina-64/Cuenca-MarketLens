import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { IMAGES } from '../../assets/images/images.constants';
import { AuthService } from '../auth/auth.service';
import { BusinessDetailModalComponent } from '../shared/business-detail-modal.component';
import { NotificationPanelComponent } from '../shared/notification-panel.component';
import { NotificacionesService } from '../shared/notificaciones.service';
import { ReportarFalloModalComponent } from '../shared/reportar-fallo-modal.component';
import { Negocio } from '../directorio/directorio.service';
import { ConsultaPunto } from '../explorar/consulta-punto.service';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NotificationPanelComponent, BusinessDetailModalComponent, ReportarFalloModalComponent],
  template: `
    <div class="admin-layout" [class.sidebar-collapsed]="sidebarCollapsed()">
      <button class="mobile-menu-toggle" type="button" aria-label="Abrir menú" (click)="menuOpen.update(value => !value)">
        <span></span><span></span><span></span>
      </button>
      @if (menuOpen()) { <button class="sidebar-scrim" type="button" aria-label="Cerrar menú" (click)="menuOpen.set(false)"></button> }

      <aside class="sidebar" [class.sidebar-open]="menuOpen()">
        <a class="brand" routerLink="/admin/dashboard" (click)="menuOpen.set(false)">
          <img [src]="images.navbarImagen" alt="">
          <span class="brand-copy"><strong>MARKETLENS</strong><small>ADMINISTRACIÓN</small></span>
        </a>
        <button type="button" class="collapse-button" (click)="toggleSidebarCollapse()" [attr.aria-expanded]="!sidebarCollapsed()" [attr.aria-label]="sidebarCollapsed() ? 'Expandir menú lateral' : 'Contraer menú lateral'" [title]="sidebarCollapsed() ? 'Expandir menú' : 'Contraer menú'">
          <span aria-hidden="true">{{ sidebarCollapsed() ? '»' : '«' }}</span><span class="nav-label">{{ sidebarCollapsed() ? 'Expandir' : '' }}</span>
        </button>
        <nav aria-label="Administración">
          <span class="nav-caption">GESTIÓN</span>
          <a routerLink="/admin/dashboard" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">⌂</span><span class="nav-label">Dashboard</span>
          </a>
          <a routerLink="/admin/negocios" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">▦</span><span class="nav-label">Negocios</span>
          </a>
          <a routerLink="/admin/categorias" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">▤</span><span class="nav-label">Categorías</span>
          </a>
          <a routerLink="/admin/reportes" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">⚑</span><span class="nav-label">Reportes de fallo</span>
          </a>
          <a routerLink="/admin/usuarios" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">♙</span><span class="nav-label">Usuarios</span>
          </a>
          <a routerLink="/admin/auditoria" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">≡</span><span class="nav-label">Auditoría</span>
          </a>
          <a routerLink="/admin/perfil" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">◎</span><span class="nav-label">Perfil</span>
          </a>
          <span class="nav-caption">MODO USUARIO</span>
          <a routerLink="/explorar" routerLinkActive="active" (click)="menuOpen.set(false)">
            <span class="nav-icon">👤</span><span class="nav-label">Ver como Usuario</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <a class="account-link" routerLink="/admin/perfil" (click)="menuOpen.set(false)" aria-label="Ir a mi perfil" title="Mi perfil">
            <span class="account-avatar" aria-hidden="true">
              @if (fotoPerfil()) { <img [src]="fotoPerfil()" alt=""> } @else { {{ initials() }} }
            </span>
            <span class="account-copy">
              @if (username()) { <strong>{{ username() }}</strong> } @else if (profileLoading()) { <strong>Cargando cuenta…</strong> } @else { <strong>Cuenta admin</strong> }
              <small>Administrador</small>
            </span>
          </a>
          <div class="settings-wrap">
            <button type="button" class="settings-button" aria-label="Configuración" aria-haspopup="true" [attr.aria-expanded]="settingsOpen()" (click)="toggleSettings()">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
            </button>
            @if (settingsOpen()) {
              <div class="settings-dropdown" role="menu">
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
      </aside>

      <div class="main-column">
        <header class="topbar">
          <div class="breadcrumb"><span>Administración</span><i>/</i><strong>{{ currentSection() }}</strong></div>
          <div class="topbar-actions">
            <span class="scope-label">El Cebollar</span>
            <div class="notification-wrap">
              <button
                type="button"
                class="notification-button"
                aria-label="Notificaciones"
                aria-controls="notifications-panel"
                [attr.aria-expanded]="notificationsOpen()"
                (click)="toggleNotifications()"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>
                @if (unreadCount() > 0) { <span class="notification-badge">{{ unreadCount() > 99 ? '99+' : unreadCount() }}</span> }
              </button>
              @if (notificationsOpen()) {
                <app-notification-panel (closed)="notificationsOpen.set(false)" (openBusiness)="openBusinessDetail($event)" />
              }
            </div>
          </div>
        </header>

        @if (profileError()) { <div class="profile-error" role="alert">{{ profileError() }}</div> }
        <main class="content"><router-outlet /></main>
      </div>
    </div>

    @if (selectedBusinessId()) {
      <app-business-detail-modal
        [businessId]="selectedBusinessId()!"
        (closed)="selectedBusinessId.set(null)"
        (viewOnMap)="viewBusinessOnMap($event)"
        (analyzed)="viewAnalysis($event)"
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
    :host { display: block; min-height: 100dvh; color: #1c1c1c; font-family: Inter, sans-serif; }
    * { box-sizing: border-box; }
    .admin-layout { min-height: 100dvh; background: #f3f2ee; }
    .sidebar { position: fixed; z-index: 1200; inset: 0 auto 0 0; width: 248px; display: flex; flex-direction: column; padding: 22px 15px 16px; background: #14253b; color: #faf9f6; }
    .brand { display: flex; align-items: center; gap: 11px; min-height: 50px; padding: 0 9px; color: inherit; text-decoration: none; }
    .brand img { width: 40px; height: 40px; object-fit: contain; }
    .brand span, .account-copy { display: flex; min-width: 0; flex-direction: column; gap: 4px; }
    .brand strong { font: 700 12px 'IBM Plex Sans', sans-serif; letter-spacing: .08em; }
    .brand small { color: #9eacbb; font-size: 8px; letter-spacing: .14em; }
    nav { display: grid; gap: 5px; margin-top: 40px; }
    .nav-caption { padding: 0 12px 9px; color: #8d9db0; font-size: 9px; font-weight: 650; letter-spacing: .16em; }
    nav a { min-height: 43px; display: flex; align-items: center; gap: 12px; padding: 0 12px; border-radius: 4px; color: #c2ccd6; font-size: 12px; text-decoration: none; transition: background .14s, color .14s; }
    nav a:hover, nav a.active { background: rgba(250,249,246,.11); color: #fff; }
    nav a.active { box-shadow: inset 2px 0 #e7e1d3; }
    .nav-icon { width: 19px; color: #bdc9d6; text-align: center; font-size: 17px; }
    .sidebar-footer { display: flex; align-items: center; gap: 9px; margin-top: auto; padding: 15px 5px 0; border-top: 1px solid rgba(250,249,246,.14); }
    .account-link { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; color: inherit; text-decoration: none; }
    .account-link:hover .account-avatar { box-shadow: 0 0 0 2px rgba(250,249,246,.35); }
    .account-avatar { width: 32px; height: 32px; flex: 0 0 32px; display: grid; place-items: center; overflow: hidden; border-radius: 50%; background: #e7e1d3; color: #14253b; font: 600 11px 'IBM Plex Sans', sans-serif; transition: box-shadow .15s ease; }
    .account-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .account-copy { flex: 1; }
    .account-copy strong { overflow: hidden; color: #faf9f6; font-size: 10px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .account-copy small { color: #9eacbb; font-size: 9px; }
    .settings-wrap { position: relative; display: flex; flex: 0 0 auto; }
    .settings-button { width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid rgba(250,249,246,.16); border-radius: 4px; background: transparent; color: #c2ccd6; cursor: pointer; }
    .settings-button:hover, .settings-button[aria-expanded="true"] { background: rgba(250,249,246,.11); color: #fff; }
    .settings-button svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
    .settings-dropdown { position: absolute; z-index: 1500; right: 0; bottom: calc(100% + 8px); width: 220px; padding: 6px; border: 1px solid #e7e1d3; border-radius: 8px; background: #faf9f6; box-shadow: 0 12px 32px rgba(20,37,59,.18); }
    .dropdown-item { display: flex; width: 100%; align-items: center; gap: 9px; padding: 9px 10px; border: 0; border-radius: 5px; background: none; color: #1c1c1c; font: 400 12px Inter, sans-serif; text-decoration: none; text-align: left; cursor: pointer; }
    .dropdown-item:hover { background: #f1eee7; }
    .dropdown-item.danger { color: #a7463e; }
    .item-icon { width: 16px; height: 16px; flex: 0 0 auto; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .language-item { justify-content: space-between; cursor: default; }
    .language-item:hover { background: none; }
    .language-value { margin-left: auto; color: #5b5f66; font-size: 11px; }
    .sidebar, .main-column { transition: width .22s ease, margin-left .22s ease, padding .22s ease; }
    .collapse-button { min-height: 42px; display: flex; align-items: center; justify-content: center; gap: 8px; margin: 10px 9px 0; padding: 0 12px; border: 1px solid rgba(250,249,246,.18); border-radius: 6px; background: transparent; color: #c2ccd6; font-size: 13px; cursor: pointer; }
    .collapse-button > span:first-child { font-size: 18px; line-height: 1; }
    .collapse-button:hover { background: rgba(250,249,246,.11); color: #fff; }
    .admin-layout.sidebar-collapsed .sidebar { width: 72px; padding-inline: 10px; }
    .admin-layout.sidebar-collapsed .main-column { margin-left: 72px; }
    .admin-layout.sidebar-collapsed .brand-copy, .admin-layout.sidebar-collapsed .account-copy, .admin-layout.sidebar-collapsed .nav-caption, .admin-layout.sidebar-collapsed .nav-label { display: none; }
    .admin-layout.sidebar-collapsed .brand { justify-content: center; padding-inline: 0; }
    .admin-layout.sidebar-collapsed nav a { justify-content: center; padding-inline: 0; }
    .admin-layout.sidebar-collapsed .collapse-button { margin-inline: 0; padding-inline: 0; }
    .admin-layout.sidebar-collapsed .sidebar-footer { justify-content: center; padding-inline: 0; }
    .admin-layout.sidebar-collapsed .settings-dropdown { left: calc(100% + 12px); right: auto; bottom: 0; }
    .main-column { min-height: 100dvh; margin-left: 248px; }
    .topbar { position: sticky; z-index: 1000; top: 0; height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 0 30px; border-bottom: 1px solid #e6e3dc; background: #faf9f6; }
    .breadcrumb { display: flex; align-items: center; gap: 11px; color: #7a7d80; font-size: 11px; }
    .breadcrumb i { color: #b8b4ab; font-style: normal; }
    .breadcrumb strong { color: #14253b; font-weight: 600; }
    .topbar-actions { display: flex; align-items: center; gap: 14px; }
    .scope-label { padding: 6px 9px; border: 1px solid #e7e1d3; border-radius: 3px; color: #5b5f66; font-size: 10px; }
    .notification-wrap { position: relative; }
    .notification-button { position: relative; width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid #dedbd4; border-radius: 4px; background: #faf9f6; color: #14253b; cursor: pointer; }
    .notification-button svg { width: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
    .notification-badge { position: absolute; top: -5px; right: -6px; min-width: 16px; height: 16px; display: grid; place-items: center; padding: 0 3px; border: 1px solid #faf9f6; border-radius: 9px; background: #b83232; color: #fff; font-size: 8px; font-weight: 700; }
    .content { width: min(100%, 1500px); margin: 0 auto; padding: 28px 30px 42px; }
    .profile-error { padding: 9px 30px; border-bottom: 1px solid #ead3d0; background: #fbefed; color: #8d3932; font-size: 12px; }
    .mobile-menu-toggle, .sidebar-scrim { display: none; }
    @media (min-width: 768px) {
      .admin-layout.sidebar-collapsed .sidebar-footer { flex-direction: column; gap: 10px; padding: 15px 0 0; }
      .admin-layout.sidebar-collapsed .account-link { flex: 0 0 auto; justify-content: center; width: 100%; }
      .admin-layout.sidebar-collapsed .settings-wrap { justify-content: center; }
    }
    @media (max-width: 1023px) {
      .sidebar { width: 230px; }
      .main-column { margin-left: 230px; }
      .topbar { padding-inline: 22px; }
      .content { padding-inline: 22px; }
    }
    @media (max-width: 767px) {
      .collapse-button { display: none; }
      .admin-layout.sidebar-collapsed .sidebar { width: min(280px, 84vw); padding: 22px 15px 16px; }
      .admin-layout.sidebar-collapsed .main-column { margin-left: 0; }
      .admin-layout.sidebar-collapsed .brand-copy { display: flex; }
      .admin-layout.sidebar-collapsed .account-copy { display: flex; }
      .admin-layout.sidebar-collapsed .nav-caption { display: block; }
      .admin-layout.sidebar-collapsed .nav-label { display: inline; }
      .admin-layout.sidebar-collapsed .brand { justify-content: flex-start; padding-inline: 9px; }
      .admin-layout.sidebar-collapsed nav a { justify-content: flex-start; padding-inline: 12px; }
      .admin-layout.sidebar-collapsed .sidebar-footer { justify-content: flex-start; padding: 15px 5px 0; }
      .admin-layout.sidebar-collapsed .settings-dropdown { left: auto; right: 0; bottom: calc(100% + 8px); }
      .sidebar { z-index: 1400; width: min(280px, 84vw); transform: translateX(-100%); transition: transform .18s ease; }
      .sidebar.sidebar-open { transform: translateX(0); }
      .sidebar-scrim { position: fixed; z-index: 1300; inset: 0; display: block; border: 0; background: rgba(12,21,31,.45); }
      .main-column { margin-left: 0; padding-top: 60px; }
      .mobile-menu-toggle { position: fixed; z-index: 1100; top: 13px; left: 12px; width: 36px; height: 34px; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 7px; border: 1px solid #dedbd4; border-radius: 4px; background: #faf9f6; cursor: pointer; }
      .mobile-menu-toggle span { height: 1.5px; background: #14253b; }
      .topbar { position: fixed; top: 0; right: 0; left: 0; z-index: 1000; height: 60px; padding: 0 14px 0 56px; }
      .breadcrumb { gap: 7px; font-size: 10px; }
      .topbar-actions { gap: 8px; }
      .scope-label { font-size: 9px; }
      .content { padding: 19px 14px 32px; }
    }
    @media (max-width: 375px) {
      .scope-label { display: none; }
      .content { padding-inline: 11px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: .01ms !important; } }
  `],
})
export class AdminShellComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificacionesService);
  private readonly subscriptions = new Subscription();
  readonly images = IMAGES;
  readonly unreadCount = toSignal(this.notifications.noLeidasCount$, { initialValue: 0 });
  readonly username = signal('');
  readonly fotoPerfil = signal<string | null>(null);
  readonly profileLoading = signal(true);
  readonly profileError = signal('');
  readonly menuOpen = signal(false);
  readonly sidebarCollapsed = signal(localStorage.getItem('marketlens_admin_sidebar_collapsed') === '1');
  readonly notificationsOpen = signal(false);
  readonly settingsOpen = signal(false);
  readonly reportModalOpen = signal(false);
  readonly selectedBusinessId = signal<string | null>(null);

  currentSection(): string {
    if (this.router.url.startsWith('/admin/usuarios')) return 'Usuarios';
    if (this.router.url.startsWith('/admin/categorias')) return 'Categorías';
    if (this.router.url.startsWith('/admin/reportes')) return 'Reportes de fallo';
    if (this.router.url.startsWith('/admin/dashboard')) return 'Dashboard General';
    if (this.router.url.startsWith('/admin/auditoria')) return 'Auditoría';
    if (this.router.url.startsWith('/admin/perfil')) return 'Perfil';
    return 'Negocios';
  }

  ngOnInit(): void {
    this.notifications.startPolling();
    this.subscriptions.add(this.auth.obtenerPerfil().subscribe({
      next: (profile) => {
        if (profile.rol !== 'ADMIN') {
          void this.router.navigateByUrl('/403');
          return;
        }
        this.username.set(profile.username);
        this.fotoPerfil.set(profile.fotoPerfil);
        this.profileLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.profileLoading.set(false);
        if (error.status !== 401) this.profileError.set('No se pudo cargar el perfil administrativo.');
      },
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.notifications.stopPolling();
  }

  initials(): string {
    const name = this.username().trim();
    return name ? name.slice(0, 2).toLocaleUpperCase('es-EC') : 'AD';
  }

  @HostListener('document:keydown.escape')
  closeSettingsOnEscape(): void {
    if (this.settingsOpen()) this.closeSettings();
    if (this.notificationsOpen()) this.notificationsOpen.set(false);
  }

  @HostListener('window:marketlens-perfil-actualizado', ['$event'])
  onPerfilActualizado(event: Event): void {
    const detail = (event as CustomEvent<{ username?: string; fotoPerfil?: string | null }>).detail;
    if (!detail) return;
    if (detail.username) this.username.set(detail.username);
    if ('fotoPerfil' in detail) this.fotoPerfil.set(detail.fotoPerfil ?? null);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (this.settingsOpen() && !target?.closest('.settings-wrap')) this.closeSettings();
    if (this.notificationsOpen() && !target?.closest('.notification-wrap')) this.notificationsOpen.set(false);
  }

  toggleSidebarCollapse(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
    localStorage.setItem('marketlens_admin_sidebar_collapsed', this.sidebarCollapsed() ? '1' : '0');
  }

  openPublicPage(path: '/terminos' | '/alcance' | '/contacto'): void {
    sessionStorage.setItem('marketlens_return_url', this.router.url);
    this.closeSettings();
    void this.router.navigateByUrl(path);
  }

  toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
    if (this.settingsOpen()) this.notificationsOpen.set(false);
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
      this.notifications.refresh();
    }
  }

  openBusinessDetail(id: string): void {
    this.notificationsOpen.set(false);
    this.selectedBusinessId.set(id);
  }

  viewBusinessOnMap(business: Negocio): void {
    void this.router.navigate(['/explorar'], { queryParams: { lat: business.lat, lng: business.lng } });
  }

  viewAnalysis(consulta: ConsultaPunto): void {
    void this.router.navigate(['/explorar'], { queryParams: { lat: consulta.lat, lng: consulta.lng } });
  }

  logout(): void {
    localStorage.removeItem('marketlens_token');
    localStorage.removeItem('marketlens_usuario');
    sessionStorage.removeItem('marketlens_return_url');
    this.notifications.clear();
    this.notificationsOpen.set(false);
    this.closeSettings();
    void this.router.navigateByUrl('/admin/login');
  }
}
