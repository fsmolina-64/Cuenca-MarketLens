import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { IMAGES } from '../../assets/images/images.constants';
import { AuthService } from '../auth/auth.service';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import { NotificacionesService } from '../shared/notificaciones.service';
import { ReportarFalloModalComponent } from '../shared/reportar-fallo-modal.component';

@Component({
  selector: 'app-user-shell',
  standalone: true,
  imports: [GeoportalHeaderComponent, RouterLink, RouterLinkActive, RouterOutlet, ReportarFalloModalComponent],
  template: `
    <div class="shell-frame" [class.rail-expanded]="railExpanded()">
      <app-geoportal-header />

      <div class="user-layout">
        <aside class="desktop-rail" aria-label="Navegación principal">
          <a class="brand" routerLink="/explorar" aria-label="Cuenca MarketLens, explorar">
            <img [src]="images.navbarImagen" alt="Cuenca MarketLens">
            <span class="brand-copy"><strong>MARKETLENS</strong><small>USUARIO</small></span>
          </a>

          <button
            type="button"
            class="rail-toggle"
            (click)="toggleRail()"
            [attr.aria-expanded]="railExpanded()"
            [attr.aria-label]="railExpanded() ? 'Contraer menú lateral' : 'Expandir menú lateral'"
            [title]="railExpanded() ? 'Contraer menú' : 'Expandir menú'"
          >
            <span aria-hidden="true">{{ railExpanded() ? '«' : '»' }}</span>
          </button>

          <nav class="rail-nav" aria-label="Navegación principal">
            <span class="nav-caption">NAVEGACIÓN</span>
            <a
              class="nav-link"
              routerLink="/explorar"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              aria-label="Explorar"
            >
              <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
                <path d="M9 3v15m6-12v15" />
              </svg>
              <span class="nav-label">Explorar</span>
            </a>
            <a
              class="nav-link"
              routerLink="/directorio"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              aria-label="Directorio"
            >
              <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 10h18l-2-6H5l-2 6Z" />
                <path d="M5 10v10h14V10M9 20v-6h6v6" />
                <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
              </svg>
              <span class="nav-label">Directorio</span>
            </a>
            <a
              class="nav-link"
              routerLink="/historial"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              aria-label="Historial"
            >
              <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
                <path d="M3 4v5h5" />
              </svg>
              <span class="nav-label">Historial</span>
            </a>
            <a
              class="nav-link"
              routerLink="/comparar"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              aria-label="Comparar"
            >
              <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7h15l-3-3m3 3-3 3" />
                <path d="M20 17H5l3 3m-3-3 3-3" />
              </svg>
              <span class="nav-label">Comparar</span>
            </a>
            <a
              class="nav-link"
              routerLink="/perfil"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              aria-label="Perfil"
            >
              <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </svg>
              <span class="nav-label">Perfil</span>
            </a>
            @if (isAdmin()) {
              <span class="nav-caption">MODO ADMIN</span>
              <a
                class="nav-link admin-back"
                routerLink="/admin/dashboard"
                aria-label="Volver como Administrador"
              >
                <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <span class="nav-label">Volver a Admin</span>
              </a>
            }
          </nav>

          <div class="sidebar-footer">
            <a class="account-link" routerLink="/perfil" aria-label="Ir a mi perfil" title="Mi perfil">
              <span class="account-avatar" aria-hidden="true">
                @if (fotoPerfil()) {
                  <img [src]="fotoPerfil()" alt="">
                } @else {
                  {{ initials() }}
                }
              </span>
              <span class="account-copy">
                <strong>{{ username() || 'Mi cuenta' }}</strong>
                <small>{{ roleLabel() }}</small>
              </span>
            </a>
            <div class="settings-wrap">
              <button type="button" class="settings-button" aria-label="Configuración" aria-haspopup="true" [attr.aria-expanded]="settingsOpen()" (click)="toggleSettings()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
              </button>
              @if (settingsOpen()) {
                <div class="settings-dropdown" role="menu">
                  @if (isAdmin()) {
                    <a role="menuitem" class="dropdown-item admin-return-item" routerLink="/admin/dashboard" (click)="closeSettings()">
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
        </aside>

        <div class="route-content">
          <router-outlet />
        </div>
      </div>
    </div>

    <nav class="mobile-tabs" aria-label="Navegación principal">
      <a
        class="tab-link"
        routerLink="/explorar"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
          <path d="M9 3v15m6-12v15" />
        </svg>
        <span>Explorar</span>
      </a>
      <a
        class="tab-link"
        routerLink="/directorio"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 10h18l-2-6H5l-2 6Z" />
          <path d="M5 10v10h14V10M9 20v-6h6v6" />
          <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        </svg>
        <span>Directorio</span>
      </a>
      <a
        class="tab-link"
        routerLink="/historial"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
          <path d="M3 4v5h5" />
        </svg>
        <span>Historial</span>
      </a>
      <a
        class="tab-link"
        routerLink="/comparar"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h15l-3-3m3 3-3 3" />
          <path d="M20 17H5l3 3m-3-3 3-3" />
        </svg>
        <span>Comparar</span>
      </a>
      <a
        class="tab-link"
        routerLink="/perfil"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
      >
        <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
        <span>Perfil</span>
      </a>
    </nav>

    @if (reportModalOpen()) {
      <app-reportar-fallo-modal
        (closed)="reportModalOpen.set(false)"
        (sent)="reportModalOpen.set(false)"
      />
    }
  `,
  styles: [`
    :host {
      --user-header-height: 68px;
      --navy: #14253b;
      --bone: #faf9f6;
      --beige: #e7e1d3;
      display: block;
      min-height: 100dvh;
      background: var(--bone);
      color: #1c1c1c;
      font-family: Inter, sans-serif;
    }

    * { box-sizing: border-box; }

    .user-layout {
      min-height: calc(100dvh - var(--user-header-height));
    }

    .route-content {
      min-width: 0;
      min-height: calc(100dvh - var(--user-header-height));
      padding-bottom: calc(76px + env(safe-area-inset-bottom));
    }

    .desktop-rail { display: none; }

    .mobile-tabs {
      position: fixed;
      z-index: 1300;
      right: 0;
      bottom: 0;
      left: 0;
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      min-height: 68px;
      padding: 6px 6px calc(5px + env(safe-area-inset-bottom));
      border-top: 1px solid rgba(231, 225, 211, .2);
      background: rgba(20, 37, 59, .97);
      box-shadow: 0 -8px 26px rgba(20, 37, 59, .16);
      backdrop-filter: blur(14px);
    }

    .tab-link {
      position: relative;
      display: flex;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      border-radius: 8px;
      color: rgba(250, 249, 246, .72);
      font-size: 9px;
      line-height: 1.1;
      text-decoration: none;
      transition: color .2s ease, background .2s ease, transform .2s ease;
      animation: nav-arrive .42s both;
    }

    .tab-link:nth-child(2) { animation-delay: .035s; }
    .tab-link:nth-child(3) { animation-delay: .07s; }
    .tab-link:nth-child(4) { animation-delay: .105s; }
    .tab-link:nth-child(5) { animation-delay: .14s; }

    .tab-link::before {
      position: absolute;
      top: 0;
      left: 50%;
      width: 0;
      height: 2px;
      border-radius: 0 0 3px 3px;
      background: var(--beige);
      content: '';
      transform: translateX(-50%);
      transition: width .24s cubic-bezier(.2, .8, .2, 1);
    }

    .tab-link:hover { color: var(--bone); transform: translateY(-2px); }
    .tab-link.active { background: rgba(250, 249, 246, .08); color: var(--bone); }
    .tab-link.active::before { width: 26px; }

    .nav-icon {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-width: 1.65;
      transition: color .2s ease, transform .24s cubic-bezier(.2, .8, .2, 1);
    }

    .tab-link.active .nav-icon { color: var(--beige); animation: icon-float 2.8s ease-in-out infinite; }
    .tab-link span { overflow: hidden; max-width: 100%; text-overflow: ellipsis; white-space: nowrap; }

    /* ===== Web (>=768px): sidebar estilo admin — logo, flecha, rutas, (Volver a Admin), usuario + engranaje abajo ===== */
    @media (min-width: 768px) {
      :host { --user-header-height: 72px; }

      .shell-frame app-geoportal-header { margin-left: 72px; transition: margin-left .22s ease; }
      .shell-frame.rail-expanded app-geoportal-header { margin-left: 248px; }

      .user-layout { display: flex; }

      .desktop-rail {
        position: fixed;
        z-index: 1200;
        inset: 0 auto 0 0;
        width: 72px;
        display: flex;
        flex-direction: column;
        padding: 18px 10px 14px;
        background: var(--navy);
        color: #faf9f6;
        box-shadow: 4px 0 18px rgba(20, 37, 59, .08);
        transition: width .22s ease, padding .22s ease;
      }

      .shell-frame.rail-expanded .desktop-rail { width: 248px; padding: 22px 15px 16px; }

      .brand { display: flex; align-items: center; justify-content: center; gap: 11px; min-height: 44px; padding: 0 4px; color: inherit; text-decoration: none; }
      .brand img { width: 44px; height: 44px; flex: 0 0 44px; object-fit: contain; }
      .shell-frame.rail-expanded .brand { justify-content: flex-start; padding-inline: 9px; }
      .shell-frame.rail-expanded .brand img { width: 40px; height: 40px; flex-basis: 40px; }
      .brand-copy { display: none; min-width: 0; flex-direction: column; gap: 4px; }
      .shell-frame.rail-expanded .brand-copy { display: flex; }
      .brand-copy strong { font: 700 12px 'IBM Plex Sans', sans-serif; letter-spacing: .08em; }
      .brand-copy small { color: #9eacbb; font-size: 8px; letter-spacing: .14em; }

      .rail-toggle {
        min-height: 42px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 10px 9px 0;
        padding: 0;
        border: 1px solid rgba(250, 249, 246, .18);
        border-radius: 6px;
        background: transparent;
        color: #c2ccd6;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }
      .shell-frame:not(.rail-expanded) .rail-toggle { margin-inline: 0; }
      .rail-toggle:hover { background: rgba(250, 249, 246, .11); color: #fff; }

      .rail-nav { display: grid; gap: 5px; margin-top: 28px; }
      .nav-caption { display: none; padding: 0 12px 9px; color: #8d9db0; font-size: 9px; font-weight: 650; letter-spacing: .16em; }
      .shell-frame.rail-expanded .nav-caption { display: block; }

      .nav-link {
        min-height: 43px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 0;
        border-radius: 4px;
        color: #c2ccd6;
        text-decoration: none;
        transition: background .14s, color .14s;
      }
      .nav-link:hover, .nav-link.active { background: rgba(250, 249, 246, .11); color: #fff; }
      .nav-link.active { box-shadow: inset 2px 0 #e7e1d3; }
      .nav-link .nav-icon { width: 20px; height: 20px; flex: 0 0 auto; }
      .nav-link .nav-label { display: none; font-size: 12px; white-space: nowrap; }
      .shell-frame.rail-expanded .nav-link { justify-content: flex-start; padding-inline: 12px; }
      .shell-frame.rail-expanded .nav-link .nav-label { display: inline; }

      .sidebar-footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        margin-top: auto;
        padding: 14px 2px 0;
        border-top: 1px solid rgba(250, 249, 246, .14);
      }
      .shell-frame.rail-expanded .sidebar-footer { justify-content: flex-start; padding: 15px 5px 0; }
      .account-link { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; color: inherit; text-decoration: none; }
      .shell-frame:not(.rail-expanded) .sidebar-footer { flex-direction: column; gap: 10px; padding: 14px 0 0; }
      .shell-frame:not(.rail-expanded) .account-link { flex: 0 0 auto; justify-content: center; width: 100%; }
      .shell-frame:not(.rail-expanded) .settings-wrap { justify-content: center; }
      .account-link:hover .account-avatar { box-shadow: 0 0 0 2px rgba(250,249,246,.35); }
      .account-avatar { width: 32px; height: 32px; flex: 0 0 32px; display: grid; place-items: center; overflow: hidden; border-radius: 50%; background: #e7e1d3; color: #14253b; font: 600 11px 'IBM Plex Sans', sans-serif; transition: box-shadow .15s ease; }
      .account-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .account-copy { display: none; min-width: 0; flex: 1; flex-direction: column; gap: 4px; }
      .shell-frame.rail-expanded .account-copy { display: flex; }
      .account-copy strong { overflow: hidden; color: #faf9f6; font-size: 10px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
      .account-copy small { color: #9eacbb; font-size: 9px; }

      .settings-wrap { position: relative; display: flex; flex: 0 0 auto; }
      .settings-button { width: 30px; height: 30px; display: grid; place-items: center; border: 1px solid rgba(250,249,246,.16); border-radius: 4px; background: transparent; color: #c2ccd6; cursor: pointer; }
      .settings-button:hover, .settings-button[aria-expanded="true"] { background: rgba(250,249,246,.11); color: #fff; }
      .settings-button svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
      .settings-dropdown { position: absolute; z-index: 1500; right: 0; bottom: calc(100% + 8px); width: 220px; padding: 6px; border: 1px solid #e7e1d3; border-radius: 8px; background: #faf9f6; box-shadow: 0 12px 32px rgba(20,37,59,.18); }
      .shell-frame:not(.rail-expanded) .settings-dropdown { left: calc(100% + 12px); right: auto; bottom: 0; }
      .dropdown-item { display: flex; width: 100%; align-items: center; gap: 9px; padding: 9px 10px; border: 0; border-radius: 5px; background: none; color: #1c1c1c; font: 400 12px Inter, sans-serif; text-decoration: none; text-align: left; cursor: pointer; }
      .dropdown-item:hover { background: #f1eee7; }
      .dropdown-item.admin-return-item { color: #2563eb; font-weight: 600; }
      .dropdown-item.admin-return-item:hover { background: #eef4ff; }
      .dropdown-item.danger { color: #a7463e; }
      .item-icon { width: 16px; height: 16px; flex: 0 0 auto; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
      .language-item { justify-content: space-between; cursor: default; }
      .language-item:hover { background: none; }
      .language-value { margin-left: auto; color: #5b5f66; font-size: 11px; }

      .route-content {
        width: calc(100% - 72px);
        margin-left: 72px;
        padding-bottom: 0;
        transition: width .22s ease, margin-left .22s ease;
      }
      .shell-frame.rail-expanded .route-content { width: calc(100% - 248px); margin-left: 248px; }

      .mobile-tabs { display: none; }
    }

    @keyframes nav-arrive {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    @keyframes icon-float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2px); }
    }

    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation-duration: .01ms !important;
        animation-iteration-count: 1 !important;
        scroll-behavior: auto !important;
        transition-duration: .01ms !important;
      }
    }
  `],
})
export class UserShellComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificaciones = inject(NotificacionesService);
  private readonly subscriptions = new Subscription();

  readonly images = IMAGES;
  readonly railExpanded = signal(localStorage.getItem('marketlens_user_rail_expanded') === '1');
  readonly isAdmin = signal(this.readIsAdmin());
  readonly username = signal('');
  readonly fotoPerfil = signal<string | null>(null);
  readonly roleLabel = signal('Usuario');
  readonly settingsOpen = signal(false);
  readonly reportModalOpen = signal(false);

  ngOnInit(): void {
    this.subscriptions.add(this.auth.obtenerPerfil().subscribe({
      next: (profile) => {
        this.username.set(profile.username);
        this.fotoPerfil.set(profile.fotoPerfil);
        this.roleLabel.set(profile.rol === 'ADMIN' ? 'Administrador' : 'Usuario');
        this.isAdmin.set(profile.rol === 'ADMIN');
      },
      error: () => undefined,
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  toggleRail(): void {
    this.railExpanded.update((expanded) => !expanded);
    localStorage.setItem('marketlens_user_rail_expanded', this.railExpanded() ? '1' : '0');
  }

  toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  closeSettings(): void {
    this.settingsOpen.set(false);
  }

  openReportModal(): void {
    this.closeSettings();
    this.reportModalOpen.set(true);
  }

  openPublicPage(path: '/terminos' | '/alcance' | '/contacto'): void {
    sessionStorage.setItem('marketlens_return_url', this.router.url);
    this.closeSettings();
    void this.router.navigateByUrl(path);
  }

  logout(): void {
    localStorage.removeItem('marketlens_token');
    localStorage.removeItem('marketlens_usuario');
    sessionStorage.removeItem('marketlens_return_url');
    this.notificaciones.clear();
    this.closeSettings();
    void this.router.navigate(['/login']);
  }

  initials(): string {
    const name = this.username().trim();
    return name ? name.slice(0, 2).toLocaleUpperCase('es-EC') : 'US';
  }

  @HostListener('document:keydown.escape')
  closeSettingsOnEscape(): void {
    if (this.settingsOpen()) this.closeSettings();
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
  }

  private readIsAdmin(): boolean {
    try {
      const stored = localStorage.getItem('marketlens_usuario');
      if (!stored) return false;
      const usuario = JSON.parse(stored) as { rol?: string };
      return usuario.rol === 'ADMIN';
    } catch {
      return false;
    }
  }
}
