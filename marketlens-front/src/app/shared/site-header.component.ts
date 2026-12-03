import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="site-header">
      <a class="brand" routerLink="/" aria-label="Cuenca MarketLens, inicio">
        <img [src]="images.logoPrincipal" alt="Cuenca MarketLens">
      </a>
      <button class="menu-toggle" type="button" (click)="menuOpen.update(open => !open)"
        [attr.aria-expanded]="menuOpen()" aria-label="Abrir menú">
        <span></span><span></span><span></span>
      </button>
      <nav class="header-nav" [class.is-open]="menuOpen()" aria-label="Navegación principal">
        <a routerLink="/" (click)="closeMenu()">Inicio</a>
        <a href="#terminos" (click)="closeMenu()">Términos</a>
        <a routerLink="/contacto" (click)="closeMenu()">Contacto</a>
        <a class="login-link" routerLink="/login" (click)="closeMenu()">Iniciar sesión</a>
        <a class="button button-dark header-cta" routerLink="/registro" (click)="closeMenu()">Regístrate <span aria-hidden="true">↗</span></a>
      </nav>
    </header>
  `,
  styles: [`
    :host{display:block;--navy:#14253b;--slate:#5b5f66;--paper:#faf9f6}
    *{box-sizing:border-box}.site-header{height:76px;padding:0 max(24px,calc((100vw - 1180px)/2));display:flex;align-items:center;justify-content:space-between;background:rgba(250,249,246,.96);border-bottom:1px solid #14253b17;position:sticky;top:0;z-index:20;backdrop-filter:blur(12px)}
    .brand{display:flex;width:190px;height:60px;align-items:center;overflow:hidden}.brand img{width:100%;height:100%;object-fit:contain}.header-nav{display:flex;align-items:center;gap:26px}.header-nav>a:not(.button){color:var(--slate);font-size:12px;text-decoration:none;transition:color .18s}.header-nav>a:hover{color:var(--navy)}
    .button{min-height:42px;padding:0 16px;display:inline-flex;align-items:center;justify-content:center;gap:12px;border:1px solid transparent;border-radius:3px;text-decoration:none;font-size:12px;font-weight:600;transition:transform .18s,box-shadow .18s,background .18s}.button:hover{transform:translateY(-2px);box-shadow:0 8px 20px #14253b20}.button-dark{background:var(--navy);color:var(--paper)}.button-dark:hover{background:#203956}.menu-toggle{display:none}
    @media(max-width:900px){.site-header{height:68px;padding-inline:18px}.brand{width:160px;height:50px}.menu-toggle{display:flex;width:40px;height:40px;flex-direction:column;align-items:center;justify-content:center;gap:5px;border:1px solid #14253b24;border-radius:3px;background:transparent}.menu-toggle span{width:17px;height:1.5px;background:var(--navy)}.header-nav{position:absolute;top:67px;left:0;right:0;padding:12px 20px 20px;display:none;flex-direction:column;align-items:stretch;gap:0;background:var(--paper);border-bottom:1px solid #14253b18;box-shadow:0 12px 20px #14253b0d}.header-nav.is-open{display:flex}.header-nav>a:not(.button){padding:14px 2px;border-bottom:1px solid #14253b12}.header-nav .header-cta{margin-top:14px}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;transition:none!important}}
  `],
})
export class SiteHeaderComponent {
  readonly images = IMAGES;
  readonly menuOpen = signal(false);
  closeMenu(): void { this.menuOpen.set(false); }
}
