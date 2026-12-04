import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="site-footer">
      <a class="brand" routerLink="/" aria-label="Cuenca MarketLens, inicio"><img [src]="images.logoPrincipal" alt="Cuenca MarketLens"></a>
      <div class="footer-meta">
        <p>© 2026 Cuenca MarketLens. Plataforma de inteligencia geoespacial.</p>
        <a class="terms-link" routerLink="/terminos">Ver Términos</a>
      </div>
    </footer>
  `,
  styles: [`
    :host{display:block;--navy:#14253b;--slate:#5b5f66;--paper:#faf9f6}
    *{box-sizing:border-box}.site-footer{min-height:96px;padding:18px max(24px,calc((100vw - 1180px)/2));display:flex;align-items:center;justify-content:space-between;gap:24px;background:#f2f0eb;border-top:1px solid #14253b12}.brand{display:block;flex:0 0 220px;width:220px;height:56px;overflow:hidden}.brand img{width:100%;height:100%;object-fit:contain}.footer-meta{display:flex;align-items:center;justify-content:flex-end;gap:18px}.footer-meta p{margin:0;color:var(--slate);font-size:10px;line-height:1.5;text-align:right}.terms-link{color:var(--navy);font-size:10px;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
    @media(max-width:600px){.site-footer{min-height:unset;padding:16px 20px;align-items:flex-start;flex-direction:column;gap:7px}.brand{flex:0 0 auto;width:180px;height:46px}.footer-meta{align-items:flex-start;justify-content:flex-start;flex-wrap:wrap;gap:3px 12px}.footer-meta p{font-size:9px;text-align:left}.terms-link{font-size:10px}}
  `],
})
export class SiteFooterComponent {
  readonly images = IMAGES;
}
