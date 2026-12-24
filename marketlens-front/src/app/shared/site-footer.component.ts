import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="site-footer" [class.auth-compact]="authCompact" [class.admin-compact]="adminCompact">
      @if (authCompact) {
        <p class="auth-copyright">© {{ currentYear }} Cuenca MarketLens · Datos para comprender la ciudad.</p>
        <a class="admin-pill" routerLink="/admin/login"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>Acceso administrativo</a>
      } @else if (adminCompact) {
        <p class="audit-footer"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg>Actividad administrativa registrada</p>
        <p class="auth-copyright">© {{ currentYear }} Cuenca MarketLens · Datos para comprender la ciudad.</p>
      } @else {
      <a class="brand" routerLink="/" aria-label="Cuenca MarketLens, inicio"><img [src]="images.logoPrincipal" alt="Cuenca MarketLens"></a>
      <nav class="footer-links" aria-label="Enlaces del sitio">
        <a routerLink="/contacto">Contacto</a>
        <a routerLink="/terminos">Términos</a>
        <a routerLink="/alcance">Alcance del Proyecto</a>
      </nav>
      <div class="footer-meta">
        <p>© {{ currentYear }} Cuenca MarketLens</p>
        <a routerLink="/admin/login">Acceso administrativo</a>
      </div>
      }
    </footer>
  `,
  styles: [`
    :host{display:block;--navy:#14253b;--slate:#5b5f66}
    *{box-sizing:border-box}.site-footer{min-height:96px;padding:18px max(24px,calc((100vw - 1180px)/2));display:flex;align-items:center;justify-content:space-between;gap:24px;background:#f2f0eb;border-top:1px solid #14253b12}.brand{display:block;flex:0 0 180px;width:180px;height:48px;overflow:hidden}.brand img{width:100%;height:100%;object-fit:contain}.footer-links{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:18px}.footer-links a{color:var(--slate);font-size:10px;text-decoration:none}.footer-links a:hover{color:var(--navy);text-decoration:underline;text-underline-offset:3px}.footer-meta{display:flex;flex-direction:column;align-items:flex-end;gap:4px}.footer-meta p{margin:0;color:var(--slate);font-size:10px;line-height:1.5;text-align:right;white-space:nowrap}.footer-meta a{color:var(--slate);font-size:10px;text-decoration:none}.footer-meta a:hover{color:var(--navy);text-decoration:underline;text-underline-offset:3px}
    .site-footer.auth-compact{min-height:unset;padding:14px 20px;flex-direction:column;justify-content:center;gap:10px;text-align:center;background:#faf9f6;border-top:1px solid #e5dfd2}.auth-copyright{margin:0;color:var(--slate);font-size:12px;line-height:1.45}.admin-pill{min-height:36px;padding:6px 14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid #dcd5c6;border-radius:10px;background:#fff;color:var(--navy);font-size:13px;text-decoration:none}.admin-pill svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    .site-footer.admin-compact{min-height:64px;padding:10px 20px;flex-direction:column;justify-content:center;gap:5px;text-align:center;background:#f5f2eb;border-top:1px solid #e5dfd2}.audit-footer{margin:0;display:flex;align-items:center;justify-content:center;gap:7px;color:#2e3b4e;font-size:12px}.audit-footer svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
    @media(min-width:761px){.site-footer.admin-compact .audit-footer{display:none}}
    @media(max-width:760px){.site-footer{min-height:unset;padding:16px 20px;align-items:flex-start;flex-direction:column;gap:10px}.brand{flex:0 0 auto;width:160px;height:42px}.footer-links{justify-content:flex-start;gap:8px 16px}.footer-meta{align-items:flex-start}.footer-meta p{font-size:9px;text-align:left}}
  `],
})
export class SiteFooterComponent {
  @Input() authCompact = false;
  @Input() adminCompact = false;
  readonly images = IMAGES;
  readonly currentYear = new Date().getFullYear();
}
