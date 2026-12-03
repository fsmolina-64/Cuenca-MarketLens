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
      <p>© 2026 Cuenca MarketLens. Plataforma de inteligencia geoespacial.</p>
    </footer>
  `,
  styles: [`
    :host{display:block;--navy:#14253b;--slate:#5b5f66;--paper:#faf9f6}
    *{box-sizing:border-box}.site-footer{min-height:96px;padding:18px max(24px,calc((100vw - 1180px)/2));display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:3px;background:#f2f0eb;border-top:1px solid #14253b12}.brand{display:block;width:190px;height:48px;overflow:hidden}.brand img{width:100%;height:100%;object-fit:contain}.site-footer p{margin:0;color:var(--slate);font-size:9px}
    @media(max-width:600px){.site-footer{min-height:88px;padding:14px 20px;gap:2px}.brand{width:170px;height:42px}.site-footer p{font-size:9px;line-height:1.5}}
  `],
})
export class SiteFooterComponent {
  readonly images = IMAGES;
}
