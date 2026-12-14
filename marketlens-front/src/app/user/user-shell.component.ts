import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';

@Component({
  selector: 'app-user-shell',
  standalone: true,
  imports: [GeoportalHeaderComponent, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <app-geoportal-header />

    <div class="user-layout" [class.rail-expanded]="railExpanded()">
      <nav class="desktop-rail" aria-label="Navegación principal">
        <a
          class="nav-link"
          routerLink="/explorar"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page"
          aria-label="Explorar"
          data-tooltip="Explorar"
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
          data-tooltip="Directorio"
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
          data-tooltip="Historial"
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
          data-tooltip="Comparar"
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
          data-tooltip="Perfil"
        >
          <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          <span class="nav-label">Perfil</span>
        </a>
        @if (isAdmin()) {
          <a
            class="nav-link admin-back"
            routerLink="/admin/dashboard"
            aria-label="Volver como Administrador"
            data-tooltip="Volver como Administrador"
          >
            <svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span class="nav-label">Volver a Admin</span>
          </a>
        }
        <button
          type="button"
          class="rail-toggle"
          (click)="toggleRail()"
          [attr.aria-expanded]="railExpanded()"
          [attr.aria-label]="railExpanded() ? 'Contraer menú lateral' : 'Expandir menú lateral'"
          [title]="railExpanded() ? 'Contraer menú' : 'Expandir menú'"
        >
          <span aria-hidden="true">{{ railExpanded() ? '«' : '»' }}</span>
          <span class="nav-label">{{ railExpanded() ? 'Contraer' : 'Expandir' }}</span>
        </button>
      </nav>

      <div class="route-content">
        <router-outlet />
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

    @media (min-width: 768px) {
      :host { --user-header-height: 72px; }

      .user-layout { display: flex; }

      .desktop-rail {
        position: fixed;
        z-index: 1200;
        top: var(--user-header-height);
        bottom: 0;
        left: 0;
        display: flex;
        width: 64px;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 18px 9px;
        border-right: 1px solid rgba(250, 249, 246, .1);
        background: var(--navy);
        box-shadow: 4px 0 18px rgba(20, 37, 59, .08);
      }

      .nav-link {
        position: relative;
        display: grid;
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
        place-items: center;
        border-radius: 8px;
        color: rgba(250, 249, 246, .72);
        text-decoration: none;
        transition: color .2s ease, background .2s ease, transform .2s ease;
        animation: nav-arrive .42s both;
      }

      .nav-link:nth-child(2) { animation-delay: .035s; }
      .nav-link:nth-child(3) { animation-delay: .07s; }
      .nav-link:nth-child(4) { animation-delay: .105s; }
      .nav-link:nth-child(5) { animation-delay: .14s; }

      .nav-link::before {
        position: absolute;
        top: 10px;
        bottom: 10px;
        left: -9px;
        width: 3px;
        border-radius: 0 3px 3px 0;
        background: var(--beige);
        content: '';
        transform: scaleY(.2);
        opacity: 0;
        transition: transform .22s ease, opacity .18s ease;
      }

      .nav-link::after {
        position: absolute;
        z-index: 2;
        top: 50%;
        left: calc(100% + 12px);
        padding: 7px 9px;
        border: 1px solid rgba(231, 225, 211, .2);
        border-radius: 4px;
        background: #1c1c1c;
        color: var(--bone);
        content: attr(data-tooltip);
        font-size: 10px;
        line-height: 1;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transform: translate(4px, -50%);
        transition: opacity .16s ease, transform .16s ease;
      }

      .nav-link:hover { background: rgba(250, 249, 246, .09); color: var(--bone); transform: translateX(2px); }
      .nav-link:hover::after, .nav-link:focus-visible::after { opacity: 1; transform: translate(0, -50%); }
      .nav-link.active { background: rgba(250, 249, 246, .12); color: var(--bone); }
      .nav-link.active::before { opacity: 1; transform: scaleY(1); }
      .nav-link.active .nav-icon { color: var(--beige); animation: icon-float 2.8s ease-in-out infinite; }
      .nav-link .nav-icon { width: 22px; height: 22px; }

      .route-content {
        width: calc(100% - 64px);
        margin-left: 64px;
        padding-bottom: 0;
        transition: width .22s ease, margin-left .22s ease;
      }

      .desktop-rail { transition: width .22s ease, padding .22s ease; }
      .nav-link .nav-label { display: none; }
      .rail-toggle {
        width: 44px;
        height: 44px;
        flex: 0 0 44px;
        display: grid;
        place-items: center;
        margin-top: auto;
        border: 1px solid rgba(250, 249, 246, .18);
        border-radius: 8px;
        background: transparent;
        color: rgba(250, 249, 246, .72);
        font-size: 16px;
        cursor: pointer;
      }
      .rail-toggle:hover { background: rgba(250, 249, 246, .09); color: var(--bone); }

      .user-layout.rail-expanded .desktop-rail { width: 216px; padding: 18px 12px; }
      .user-layout.rail-expanded .nav-link { width: 100%; justify-content: flex-start; gap: 11px; padding-inline: 12px; }
      .user-layout.rail-expanded .nav-link .nav-label { display: inline; font-size: 12px; font-weight: 600; white-space: nowrap; }
      .user-layout.rail-expanded .nav-link::after { display: none; }
      .user-layout.rail-expanded .rail-toggle { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; }
      .user-layout.rail-expanded .rail-toggle .nav-label { display: inline; font-size: 12px; font-weight: 600; }
      .user-layout.rail-expanded .route-content { width: calc(100% - 216px); margin-left: 216px; }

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
export class UserShellComponent {
  readonly railExpanded = signal(localStorage.getItem('marketlens_user_rail_expanded') === '1');
  readonly isAdmin = signal(this.readIsAdmin());

  toggleRail(): void {
    this.railExpanded.update((expanded) => !expanded);
    localStorage.setItem('marketlens_user_rail_expanded', this.railExpanded() ? '1' : '0');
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
