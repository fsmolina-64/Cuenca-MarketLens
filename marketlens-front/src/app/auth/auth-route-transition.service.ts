import { Injectable, signal } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';

type AuthRoute = 'login' | 'register' | 'admin' | '';
type TransitionKind = 'horizontal-forward' | 'horizontal-back' | 'admin-enter' | 'admin-exit' | 'none';

@Injectable({ providedIn: 'root' })
export class AuthRouteTransitionService {
  readonly direction = signal<TransitionKind>('none');
  private readonly authRoutes = new Set<AuthRoute>(['login', 'register', 'admin']);

  constructor(router: Router) {
    this.preloadBackgrounds();
    router.events.subscribe(event => {
      if (!(event instanceof NavigationStart)) return;
      const from = this.routeType(router.url);
      const to = this.routeType(event.url);
      if (!this.authRoutes.has(from) || !this.authRoutes.has(to) || from === to) {
        this.direction.set('none');
        return;
      }

      if (from === 'login' && to === 'register') this.direction.set('horizontal-forward');
      else if (from === 'register' && to === 'login') this.direction.set('horizontal-back');
      else if (to === 'admin') this.direction.set('admin-enter');
      else if (from === 'admin') this.direction.set('admin-exit');

      if (window.matchMedia('(max-width: 1023px)').matches && window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  private routeType(url: string): AuthRoute {
    const path = url.split(/[?#]/, 1)[0].replace(/\/$/, '');
    if (path === '/login') return 'login';
    if (path === '/registro') return 'register';
    if (path === '/admin/login') return 'admin';
    return '';
  }

  private preloadBackgrounds(): void {
    const backgrounds = [
      'assets/images/fondologin.jpeg',
      'assets/images/fondoregister.jpeg',
      'assets/images/fondoadmin.jpeg',
      'assets/images/fondologinmobil.jpeg',
      'assets/images/fondoregistermobile.jpeg',
      'assets/images/fondoadmin-mobile.jpeg',
    ];
    for (const source of backgrounds) {
      const image = new Image();
      image.src = source;
    }
  }
}
