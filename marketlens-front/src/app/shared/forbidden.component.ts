import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { GeoportalHeaderComponent } from './geoportal-header.component';
import { SiteFooterComponent } from './site-footer.component';
import { SiteHeaderComponent } from './site-header.component';
import { NotificacionesService } from './notificaciones.service';

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [RouterLink, GeoportalHeaderComponent, SiteHeaderComponent, SiteFooterComponent],
  template: `
    @if (authenticated()) {
      <app-geoportal-header />
    } @else {
      <app-site-header />
    }

    <main class="error-page" [class.is-forbidden]="forbidden()" [attr.aria-labelledby]="'error-title'">
      <section class="error-content">
        <span class="error-code" aria-hidden="true">{{ forbidden() ? '403' : '404' }}</span>
        <h1 id="error-title">{{ forbidden() ? 'Acceso denegado' : 'Página no encontrada' }}</h1>
        @if (forbidden()) {
          <p>Esta sección requiere rol de Administrador.</p>
        } @else {
          <p>La página que buscas no existe o cambió de dirección.</p>
        }

        <div class="actions">
          @if (forbidden()) {
            <a class="button button-primary" routerLink="/explorar">Volver al inicio <span aria-hidden="true">→</span></a>
            @if (authenticated()) {
              <button class="button button-secondary" type="button" (click)="logout()">Cerrar sesión</button>
            }
          } @else {
            <a class="button button-primary" [routerLink]="authenticated() ? '/explorar' : '/'">Volver al inicio <span aria-hidden="true">→</span></a>
            @if (authenticated()) {
              <a class="button button-secondary" routerLink="/explorar">Explorar mapa</a>
            }
          }
        </div>

        <nav class="shortcuts" [attr.aria-label]="forbidden() ? null : 'Accesos directos'">
          @if (!forbidden() && authenticated()) {
            <span>Accesos directos</span>
            <div class="shortcut-links">
              <a routerLink="/explorar">Explorar</a>
              <a routerLink="/directorio">Directorio</a>
              <a routerLink="/historial">Historial</a>
            </div>
          } @else if (!forbidden()) {
            <span>Accesos directos</span>
            <div class="shortcut-links">
              <a routerLink="/login">Iniciar sesión</a>
              <a routerLink="/registro">Crear cuenta</a>
            </div>
          }
        </nav>
      </section>
    </main>

    @if (!authenticated()) {
      <app-site-footer />
    }
  `,
  styles: [`
    :host { min-height: 100dvh; display: flex; flex-direction: column; background: #faf9f6; color: #1c1c1c; font-family: Inter, sans-serif; }
    .error-page { flex: 1; display: grid; place-items: center; padding: 46px 22px 58px; background: radial-gradient(circle at 50% 40%, rgba(231,225,211,.35), transparent 34%); }
    .error-content { width: min(100%, 620px); display: flex; flex-direction: column; align-items: center; text-align: center; }
    .error-code { color: #14253b; font: 600 clamp(96px, 20vw, 164px)/.92 'IBM Plex Sans', sans-serif; letter-spacing: -.075em; }
    h1 { margin: 18px 0 8px; color: #14253b; font: 600 clamp(24px, 4vw, 32px)/1.2 'IBM Plex Sans', sans-serif; letter-spacing: -.025em; }
    p { max-width: 430px; margin: 0; color: #5b5f66; font-size: 13px; line-height: 1.65; }
    .actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 25px; }
    .button { min-height: 42px; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 0 16px; border: 1px solid #14253b; border-radius: 4px; font-size: 11px; font-weight: 600; text-decoration: none; transition: background .16s, color .16s, border-color .16s; }
    .button-primary { background: #14253b; color: #faf9f6; }
    .button-primary:hover { border-color: #203d5c; background: #203d5c; }
    .button-secondary { background: transparent; color: #14253b; cursor: pointer; }
    .button-secondary:hover { background: #e7e1d3; }
    .button:focus-visible, .shortcut-links a:focus-visible { outline: 2px solid #5b5f66; outline-offset: 3px; }
    .shortcuts { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 33px; }
    .shortcuts > span { color: #7a7d80; font-size: 9px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }
    .shortcut-links { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
    .shortcut-links a { min-height: 30px; display: inline-flex; align-items: center; padding: 0 10px; border: 1px solid #e7e1d3; border-radius: 18px; background: #f5f3ee; color: #344456; font-size: 10px; text-decoration: none; }
    .shortcut-links a:hover { border-color: #14253b; color: #14253b; }
    .is-forbidden { background: radial-gradient(circle at 50% 40%, rgba(231,225,211,.28), transparent 34%); }
    .is-forbidden .error-code { font-size: clamp(88px, 18vw, 140px); }
    .is-forbidden .shortcuts { display: none; }
    @media (max-width: 600px) {
      .error-page { padding: 35px 18px 42px; }
      .error-code { font-size: clamp(90px, 29vw, 130px); }
      h1 { margin-top: 16px; }
      p { font-size: 12px; }
      .actions { width: 100%; gap: 8px; }
      .button { min-height: 41px; padding-inline: 12px; }
      .shortcuts { margin-top: 28px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; transition-duration: .01ms !important; } }
  `],
})
export class ForbiddenComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificacionesService);
  readonly authenticated = signal(!!localStorage.getItem('marketlens_token'));
  readonly forbidden = signal(false);

  ngOnInit(): void {
    this.forbidden.set(Number(this.route.snapshot.data['status']) === 403);
  }

  logout(): void {
    localStorage.removeItem('marketlens_token');
    localStorage.removeItem('marketlens_usuario');
    this.notifications.clear();
    void this.router.navigateByUrl('/login');
  }
}
