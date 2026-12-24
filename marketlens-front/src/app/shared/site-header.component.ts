import { Component, HostListener, Input, inject, OnDestroy, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';

const SCROLL_SHADOW_THRESHOLD = 12;

@Component({
  selector: 'app-site-header',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header
      class="site-header"
      [class.is-scrolled]="scrolled()"
      [class.is-admin-page]="isAdminPage() && !authDesktop"
      [class.has-auth-admin]="authAdmin"
      [class.is-auth-hero]="authHero"
      [class.is-auth-desktop]="authDesktop"
    >
      @if (limpio) {
        <button class="brand brand-button" type="button" (click)="goBack()" aria-label="Regresar a la página anterior">
          <img [src]="images.logoPrincipal" alt="Cuenca MarketLens">
        </button>
        <button class="button button-dark header-cta back-button" type="button" (click)="goBack()">↩ Regresar</button>
      } @else {
        <a class="brand" routerLink="/" aria-label="Cuenca MarketLens, inicio">
          @if (authHero) { <span class="auth-brand-mark" aria-hidden="true">C<span></span></span><span class="auth-brand-name">Cuenca MarketLens</span> }
          @else { <img [src]="images.logoPrincipal" alt="Cuenca MarketLens"> }
          @if (authAdmin) { <span class="auth-admin-badge">ADMIN</span> }
        </a>
        <button class="menu-toggle" type="button" (click)="toggleMenu()"
          [attr.aria-expanded]="menuOpen()" aria-label="Abrir menú">
          <span></span><span></span><span></span>
        </button>
        <nav class="header-nav" [class.is-open]="menuOpen()" aria-label="Navegación principal">
          <a routerLink="/" fragment="inicio" (click)="closeMenu()">Inicio</a>
          <a routerLink="/alcance" (click)="rememberReturn()">Alcance</a>
          <a routerLink="/contacto" fragment="equipo" (click)="rememberReturn()">Equipo - Contacto</a>
          <a routerLink="/terminos" (click)="rememberReturn()">Términos</a>
          @if (!authDesktop && !isLoginPage()) {
            <a class="login-link" routerLink="/login" (click)="closeMenu()">Iniciar sesión</a>
          }
          @if (!authDesktop && !isRegisterPage()) {
            <a class="button button-dark header-cta" routerLink="/registro" (click)="closeMenu()">Regístrate <span aria-hidden="true">↗</span></a>
          }
        </nav>
      }
    </header>
  `,
  styles: [`
    :host{
      display:block;
      position:sticky;
      top:0;
      z-index:20;
      --navy:#14253b;
      --navy-rgb:20,37,59;
      --slate:#5b5f66;
      --paper:#faf9f6;
      --header-bg: rgba(250,249,246,.94);
      --header-shadow: none;
      --header-border: rgba(var(--navy-rgb), .09);
    }
    *{box-sizing:border-box}

    .site-header{
      height:76px;
      padding:0 max(24px,calc((100vw - 1180px)/2));
      display:flex;align-items:center;justify-content:space-between;
      background:var(--header-bg);
      border-bottom:1px solid var(--header-border);
      box-shadow:var(--header-shadow);
      position:sticky;top:0;z-index:20;
      backdrop-filter:blur(12px);
      transform:translateY(0);
      transition:transform .32s cubic-bezier(.4,0,.2,1), box-shadow .3s ease, background-color .3s ease, border-color .3s ease;
      animation:header-drop .5s cubic-bezier(.16,1,.3,1);
    }
    /* Entrada única al cargar la app: el header es persistente entre rutas, así que no se repite al navegar */
    @keyframes header-drop{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}

    .site-header.is-scrolled{
      --header-bg: rgba(250,249,246,.98);
      --header-shadow: 0 16px 32px -18px rgba(var(--navy-rgb),.38);
      --header-border: rgba(var(--navy-rgb), .14);
      backdrop-filter:blur(18px);
    }
    /* Desktop auth uses the landing header motion and finish unchanged. */
    .site-header.is-auth-desktop{height:76px;padding:0 max(24px,calc((100vw - 1180px)/2));background:var(--header-bg);border-bottom:1px solid var(--header-border);box-shadow:var(--header-shadow);backdrop-filter:blur(12px);transform:translateY(0);transition:transform .32s cubic-bezier(.4,0,.2,1),box-shadow .3s ease,background-color .3s ease,border-color .3s ease;animation:header-drop .5s cubic-bezier(.16,1,.3,1)}
    .site-header.is-auth-desktop.is-scrolled{--header-bg:rgba(250,249,246,.98);--header-shadow:0 16px 32px -18px rgba(var(--navy-rgb),.38);--header-border:rgba(var(--navy-rgb),.14);backdrop-filter:blur(18px)}
    .site-header.is-auth-desktop .brand img{transition:transform .3s ease}
    .site-header.is-auth-desktop .brand:hover img{transform:scale(1.05)}
    .site-header.is-auth-desktop .header-nav>a:not(.button)::after{transition:transform .25s ease}
    .site-header.is-admin-page{--header-bg:rgba(11,25,42,.94);--header-border:rgba(190,207,227,.16);--header-shadow:0 8px 24px rgba(2,11,21,.18)}
    .site-header.is-admin-page.is-scrolled{--header-bg:rgba(11,25,42,.98);--header-shadow:0 12px 28px rgba(2,11,21,.28)}
    .site-header.is-admin-page .brand img{filter:brightness(0) invert(1)}
    .site-header.is-admin-page .header-nav>a:not(.button){color:#c5d0de}
    .site-header.is-admin-page .header-nav>a:not(.button):hover{color:#fff}
    .site-header.is-admin-page .header-nav>a:not(.button)::after{background:#c5d0de}
    .site-header.is-admin-page .login-link{border-color:#a9bacd;color:#f3f5f8!important;background:rgba(255,255,255,.04)}
    .site-header.is-admin-page .login-link:hover{color:var(--navy)!important;background:var(--sand)}

    .brand{display:flex;width:190px;height:60px;align-items:center;overflow:hidden}
    .brand-button{padding:0;border:0;background:none;cursor:pointer}
    .back-button{cursor:pointer;font:inherit}
    .brand img{width:100%;height:100%;object-fit:contain;transition:transform .3s ease}
    .brand:hover img{transform:scale(1.05)}

    .header-nav{display:flex;align-items:center;gap:26px}
    .header-nav>a:not(.button){position:relative;color:var(--slate);font-size:12px;text-decoration:none;transition:color .18s}
    .header-nav>a:not(.button)::after{
      content:'';position:absolute;left:0;right:0;bottom:-6px;height:2px;
      background:var(--navy);transform:scaleX(0);transform-origin:left;
      transition:transform .25s ease;
    }
    .header-nav>a:hover{color:var(--navy)}
    .header-nav>a:not(.button):hover::after{transform:scaleX(1)}
    .header-nav .login-link::after{display:none} /* tiene su propio tratamiento visual, evita doble subrayado */

    .button{min-height:46px;padding:0 18px;display:inline-flex;align-items:center;justify-content:center;gap:12px;border:1px solid transparent;border-radius:6px;text-decoration:none;font-size:12px;font-weight:650;transition:transform .28s cubic-bezier(.2,.65,.3,1),box-shadow .28s ease,background-color .28s ease,color .28s ease}
    .button:hover{transform:translateY(-1px);box-shadow:0 5px 14px rgba(var(--navy-rgb),.15)}
    .button:focus-visible,.header-nav>a:focus-visible,.brand:focus-visible,.menu-toggle:focus-visible{outline:2px solid var(--navy);outline-offset:3px}
    .button-dark{position:relative;overflow:hidden;border-color:var(--navy);background:#14253b;color:var(--paper);box-shadow:0 2px 5px rgba(var(--navy-rgb),.12)}
    .button-dark::before{content:'';position:absolute;inset:-60% auto -60% -45%;width:24%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.14),transparent);transform:translateX(-160%) rotate(18deg);transition:transform .7s cubic-bezier(.2,.65,.3,1)}
    .button-dark:hover{background:#203956}
    .button-dark:hover::before{transform:translateX(520%) rotate(18deg)}
    .header-cta span{position:relative;z-index:1;width:21px;height:21px;display:grid;place-items:center;border:1px solid rgba(250,249,246,.28);border-radius:50%;font-size:11px;transition:transform .28s cubic-bezier(.2,.65,.3,1),background-color .28s ease}
    .header-cta:hover span{transform:translate(1px,-1px);background:rgba(250,249,246,.1)}
    .header-nav .login-link{position:relative;overflow:hidden;min-height:46px;padding:0 18px;display:inline-flex;align-items:center;border:1px solid var(--navy);border-radius:6px;color:var(--navy)!important;background:var(--paper);font-size:12px;font-weight:650;text-decoration:none;transition:color .28s ease,background-color .28s ease,transform .28s cubic-bezier(.2,.65,.3,1),box-shadow .28s ease}
    .header-nav .login-link::before{content:'';position:absolute;inset:-60% auto -60% -45%;width:24%;background:linear-gradient(90deg,transparent,rgba(20,37,59,.1),transparent);transform:translateX(-160%) rotate(18deg);transition:transform .7s cubic-bezier(.2,.65,.3,1);pointer-events:none}
    .header-nav .login-link:hover{color:var(--navy)!important;background:var(--sand);transform:translateY(-1px);box-shadow:0 5px 14px rgba(var(--navy-rgb),.15)}
    .header-nav .login-link:hover::before{transform:translateX(520%) rotate(18deg)}

    .menu-toggle{display:none}
    .site-header.is-auth-hero{height:64px;padding-inline:20px;background:transparent;border:0;border-bottom:1px solid rgba(255,255,255,.1);box-shadow:none;backdrop-filter:none;animation:none}
    .site-header.is-auth-hero .brand{width:auto;height:46px;flex:0 1 auto;display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;filter:none}
    .auth-brand-mark{position:relative;display:grid;place-items:center;width:32px;height:34px;color:#fff;font:800 34px/1 "Segoe UI",Arial,sans-serif}.auth-brand-mark span{position:absolute;right:0;top:14px;width:5px;height:5px;border-radius:50%;background:#fff}.auth-brand-name{color:#fff;font-size:17px;font-weight:650;letter-spacing:-.25px;white-space:nowrap}
    .auth-admin-badge{padding:3px 9px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(255,255,255,.06);color:#eef2f6;font-size:10px;font-weight:600;letter-spacing:.1em}
    .site-header.has-auth-admin:not(.is-auth-hero) .brand{width:auto;gap:12px;overflow:visible}
    .site-header.has-auth-admin:not(.is-auth-hero) .brand img{width:190px;flex:none}
    .site-header.has-auth-admin:not(.is-auth-hero) .auth-admin-badge{padding:3px 9px;border-color:#d3dae5;background:#e4e8ee;color:#0e1b2b;transform-origin:left center;animation:auth-admin-badge-in 220ms cubic-bezier(.22,1,.36,1) both}
    .site-header.is-auth-hero .auth-admin-badge{padding:3px 9px;border-color:rgba(255,255,255,.28);background:rgba(255,255,255,.06);color:#eef2f6}
    @keyframes auth-admin-badge-in{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
    .site-header.is-auth-hero .menu-toggle{border-color:rgba(255,255,255,.28);border-radius:10px;background:rgba(20,37,59,.45)}
    .site-header.is-auth-hero .menu-toggle span{background:#fff}
    .site-header.is-auth-hero .header-nav{z-index:40}
    .menu-toggle span{transition:transform .3s ease,opacity .2s ease}
    .menu-toggle[aria-expanded="true"] span:nth-child(1){transform:translateY(6.5px) rotate(45deg)}
    .menu-toggle[aria-expanded="true"] span:nth-child(2){opacity:0}
    .menu-toggle[aria-expanded="true"] span:nth-child(3){transform:translateY(-6.5px) rotate(-45deg)}

    @media(max-width:900px){
      .site-header{height:68px;padding-inline:18px}
      .site-header.is-auth-hero{height:64px;padding-inline:20px}
      .brand{width:160px;height:50px}
      .menu-toggle{display:flex;width:40px;height:40px;flex-direction:column;align-items:center;justify-content:center;gap:5px;border:1px solid #14253b24;border-radius:3px;background:transparent;transition:background-color .2s ease}
      .menu-toggle:hover{background:#14253b0d}
      .menu-toggle span{width:17px;height:1.5px;background:var(--navy)}
      .site-header.is-admin-page .menu-toggle{border-color:rgba(190,207,227,.3)}
      .site-header.is-admin-page .menu-toggle span{background:#e8eef5}

      .header-nav{
        position:absolute;top:100%;left:0;right:0; /* top:100% en vez de un px fijo: ya no depende de que coincida con la altura exacta del header */
        padding:12px 20px 20px;
        display:flex;flex-direction:column;align-items:stretch;gap:0;
        background:var(--paper);
        border-bottom:1px solid #14253b18;
        box-shadow:0 16px 28px -10px rgba(var(--navy-rgb),.18);
        max-height:0;overflow:hidden;opacity:0;transform:translateY(-8px);pointer-events:none;
        transition:max-height .35s ease,opacity .25s ease,transform .3s ease;
      }
      .header-nav.is-open{max-height:480px;opacity:1;transform:translateY(0);pointer-events:auto}
      .site-header.is-admin-page .header-nav{background:#0b192a;border-bottom-color:rgba(190,207,227,.16)}
      .header-nav>a:not(.button)::after{display:none} /* el subrayado no aplica en el menú apilado */
      .header-nav>a:not(.button){padding:14px 2px;border-bottom:1px solid #14253b12}
      .header-nav .login-link{width:100%;margin-top:14px;justify-content:center}
      .header-nav .header-cta{width:100%;margin-top:10px}
    }

    @media(prefers-reduced-motion:reduce){
      *,*::before,*::after{scroll-behavior:auto!important;transition:none!important}
      .site-header{animation:none}
      .header-cta::before{display:none}
      .header-nav .login-link::before{display:none}
    }
  `],
})
export class SiteHeaderComponent implements OnDestroy {
  readonly images = IMAGES;
  readonly menuOpen = signal(false);
  readonly scrolled = signal(false);
  @Input() limpio = false;
  @Input() authHero = false;
  @Input() authDesktop = false;
  @Input() authAdmin = false;
  private readonly router = inject(Router);

  private lastScrollY = 0;
  private scrollFrameId: number | null = null;

  toggleMenu(): void {
    this.menuOpen.update(open => !open);
  }

  isLoginPage(): boolean { return this.currentPath() === '/login'; }
  isRegisterPage(): boolean { return this.currentPath() === '/registro'; }
  isAdminPage(): boolean { return this.currentPath() === '/admin/login'; }

  private currentPath(): string {
    return this.router.url.split(/[?#]/, 1)[0];
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  rememberReturn(): void {
    if (localStorage.getItem('marketlens_token')) {
      sessionStorage.setItem('marketlens_return_url', this.router.url);
    }
    this.closeMenu();
  }

  goBack(): void {
    this.closeMenu();
    const returnUrl = sessionStorage.getItem('marketlens_return_url');
    if (returnUrl && returnUrl.split(/[?#]/, 1)[0] !== this.currentPath()) {
      sessionStorage.removeItem('marketlens_return_url');
      void this.router.navigateByUrl(returnUrl);
      return;
    }
    sessionStorage.removeItem('marketlens_return_url');
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    void this.router.navigateByUrl(this.fallbackUrl());
  }

  private fallbackUrl(): string {
    if (!localStorage.getItem('marketlens_token')) return '/';
    try {
      const stored = localStorage.getItem('marketlens_usuario');
      const usuario = stored ? JSON.parse(stored) as { rol?: string } : null;
      return usuario?.rol === 'ADMIN' ? '/admin/dashboard' : '/explorar';
    } catch {
      return '/explorar';
    }
  }


  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.scrollFrameId !== null) return;
    this.scrollFrameId = requestAnimationFrame(() => {
      this.updateHeaderVisibility();
      this.scrollFrameId = null;
    });
  }

  @HostListener('document:keydown.escape')
  onEscapePressed(): void {
    this.closeMenu();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!(event.target instanceof Element) || !event.target.closest('.site-header')) this.closeMenu();
  }

  ngOnDestroy(): void {
    if (this.scrollFrameId !== null) cancelAnimationFrame(this.scrollFrameId);
  }

  private updateHeaderVisibility(): void {
    const currentScrollY = window.scrollY;
    this.scrolled.set(currentScrollY > SCROLL_SHADOW_THRESHOLD);
    this.lastScrollY = currentScrollY;
  }
}
