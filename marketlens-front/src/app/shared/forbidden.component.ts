import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="forbidden">
      <span>403</span>
      <h1>Acceso restringido</h1>
      <p>Tu cuenta no tiene permisos para acceder al área de administración.</p>
      <a routerLink="/">Volver al inicio</a>
    </main>
  `,
  styles: [`
    :host { display: grid; min-height: 100dvh; place-items: center; padding: 24px; background: #faf9f6; color: #1c1c1c; font-family: Inter, sans-serif; }
    .forbidden { width: min(100%, 440px); text-align: center; }
    .forbidden > span { color: #14253b; font: 700 14px 'IBM Plex Sans', sans-serif; letter-spacing: .16em; }
    h1 { margin: 14px 0 8px; color: #14253b; font: 600 28px 'IBM Plex Sans', sans-serif; }
    p { margin: 0 0 24px; color: #5b5f66; font-size: 14px; line-height: 1.6; }
    a { display: inline-flex; min-height: 42px; align-items: center; padding: 0 16px; border-radius: 4px; background: #14253b; color: #fff; font-size: 13px; text-decoration: none; }
  `],
})
export class ForbiddenComponent {}
