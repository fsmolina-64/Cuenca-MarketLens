import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';
import { SiteHeaderComponent } from '../shared/site-header.component';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { AuthRouteTransitionService } from './auth-route-transition.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SiteHeaderComponent, SiteFooterComponent],
  template: `
    <main class="admin-page" [attr.data-route-transition]="transition.direction()">
      <app-site-header class="desktop-auth-header" [authDesktop]="true" [authAdmin]="true" />
      <section class="hero-panel" aria-label="Acceso administrativo">
        <img class="hero-image desktop-image" src="assets/images/fondoadmin.jpeg" alt="" aria-hidden="true">
        <img class="hero-image mobile-image" src="assets/images/fondoadmin-mobile.jpeg" alt="" aria-hidden="true">
        <div class="hero-overlay" aria-hidden="true"></div>
        <app-site-header class="admin-mobile-header" [authHero]="true" [authAdmin]="true" />
        <div class="hero-content">
          <div class="hero-top">
            <a class="back-link" routerLink="/">← Volver al inicio</a>
            <div class="brand-line"><span class="brand-mark" aria-hidden="true">C<span></span></span><strong>Cuenca MarketLens</strong><span class="admin-tag">ADMIN</span></div>
          </div>
          <div class="hero-copy">
            <p class="section-label">AREA DE ACCESO CONTROLADO</p>
            <h1>Administración<br>de MarketLens</h1>
            <p class="description">Acceso restringido para gestionar usuarios, negocios y datos de la plataforma.</p>
            <div class="audit-note"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></svg><span><strong>Actividad administrativa registrada</strong><small>Las acciones administrativas quedan registradas para auditoría.</small></span></div>
          </div>
          <p class="institution">Instituto Tecnologico Superior Particular Sudamericano · Desarrollo de Software</p>
        </div>
      </section>

      <section class="form-panel" aria-labelledby="login-title">
        <article class="admin-card">
          <div class="shield" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 19 6v5c0 4.8-3 8-7 10-4-2-7-5.2-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></div>
          <div class="access-badge"><span></span> ACCESO ADMINISTRATIVO</div>
          <h2 id="login-title">Iniciar sesión</h2>
          <p class="intro">Ingresa tus credenciales de administrador.</p>
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <label for="admin-email">Correo electronico</label>
            <div class="input-wrap" [class.invalid]="form.controls.email.touched && form.controls.email.invalid"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg><input id="admin-email" type="email" formControlName="email" autocomplete="username" placeholder="admin@tudominio.com" [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched"></div>
            @if (form.controls.email.touched && form.controls.email.invalid) { <small class="field-error">Ingresa un correo electronico valido.</small> }
            <label for="admin-password">Contraseña</label>
            <div class="input-wrap" [class.invalid]="form.controls.password.touched && form.controls.password.invalid"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="admin-password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" placeholder="Ingresa tu contraseña"><button class="reveal" type="button" (click)="showPassword.update(v => !v)" [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'" [attr.aria-pressed]="showPassword()">@if (showPassword()) { <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 5 9 7a9.7 9.7 0 0 1-3.1 3.8M6.2 6.2C4.2 7.5 3 9.6 3 12c0 2 4 7 9 7 1.2 0 2.3-.3 3.3-.8"/></svg> } @else { <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12s3-7 9-7 9 7 9 7-3 7-9 7-9-7-9-7Z"/><circle cx="12" cy="12" r="3"/></svg> }</button></div>
            @if (form.controls.password.touched && form.controls.password.invalid) { <small class="field-error">Ingresa tu contraseña.</small> }
            @if (errorMessage()) { <div class="error-banner" role="alert">{{ errorMessage() }}</div> }
            <button class="submit" type="submit" [disabled]="loading()">@if (loading()) { <span class="spinner" aria-hidden="true"></span> Verificando… } @else { Continuar <span aria-hidden="true">→</span> }</button>
          </form>
          <p class="reserved"><span></span>Acceso reservado para administradores</p>
          <p class="user-access">¿Buscas el geoportal? <a routerLink="/login">Acceso de usuarios</a></p>
        </article>
      </section>
      <app-site-footer [adminCompact]="true" />
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;color:#1c1c1c;font-family:Inter,"Segoe UI",Arial,sans-serif}*{box-sizing:border-box}
    .admin-page{min-height:100vh;display:grid;grid-template-columns:52% 48%;background:#faf9f6}.hero-panel{position:relative;min-height:100vh;overflow:hidden;background:#0e1b2b;color:#faf9f6}.hero-image,.hero-overlay{position:absolute;inset:0;width:100%;height:100%}.hero-image{object-fit:cover;object-position:right bottom;pointer-events:none}.mobile-image{display:none}.hero-overlay{background:linear-gradient(90deg,rgba(14,27,43,.88) 0%,rgba(14,27,43,.48) 55%,rgba(14,27,43,.1) 100%)}.hero-content{position:relative;z-index:2;min-height:100vh;padding:clamp(32px,5vw,64px);display:flex;flex-direction:column;justify-content:space-between}.hero-top{display:flex;flex-direction:column;align-items:flex-start;gap:22px}.back-link{color:rgba(250,249,246,.75);font-size:13px;text-decoration:none}.back-link:hover{color:#fff}.brand-line{display:flex;align-items:center;gap:11px;color:#fff}.brand-line strong{font-size:19px;font-weight:650}.brand-mark{position:relative;width:34px;height:36px;display:grid;place-items:center;font:800 36px/1 "Segoe UI",Arial,sans-serif}.brand-mark span{position:absolute;top:15px;right:0;width:5px;height:5px;border-radius:50%;background:#fff}.admin-tag{margin-left:1px;padding:3px 9px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:rgba(255,255,255,.06);font-size:10px;letter-spacing:.1em}.hero-copy{max-width:470px;margin:22px 0}.section-label{margin:0 0 16px;color:#dcd5c6;font-size:13px;letter-spacing:1px}.hero-copy h1{margin:0 0 16px;color:#fff;font-family:"IBM Plex Sans",Inter,"Segoe UI",sans-serif;font-size:clamp(34px,3.2vw,48px);line-height:1.12;letter-spacing:-.7px}.description{max-width:46ch;margin:0;color:rgba(250,249,246,.8);font-size:15px;line-height:1.55}.audit-note{max-width:360px;margin-top:20px;padding-top:18px;border-top:1px solid rgba(255,255,255,.14);display:flex;align-items:flex-start;gap:12px}.audit-note svg{width:23px;height:23px;flex:none;fill:none;stroke:#dce3ee;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.audit-note strong,.audit-note small{display:block}.audit-note strong{color:#fff;font-size:13px}.audit-note small{margin-top:4px;color:rgba(250,249,246,.68);font-size:12px;line-height:1.4}.institution{margin:0;color:rgba(250,249,246,.6);font-size:12px}
    .form-panel{min-height:100vh;padding:28px 24px;display:flex;align-items:center;justify-content:center;background:#faf9f6}.admin-card{width:min(100%,400px);text-align:center}.shield{width:44px;height:44px;margin:0 auto 14px;display:grid;place-items:center;border:1px solid #d3dae5;border-radius:50%;background:#e4e8ee}.shield svg{width:23px;height:23px;fill:none;stroke:#0e1b2b;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.access-badge{display:table;margin:0 auto 15px;padding:6px 12px;border-radius:999px;background:#e4e8ee;color:#0e1b2b;font-size:11px;font-weight:650;letter-spacing:.7px}.access-badge span,.reserved span{display:inline-block;width:7px;height:7px;margin-right:7px;border-radius:50%;background:#0e1b2b}.admin-card h2{margin:0 0 5px;color:#1c1c1c;font-family:"IBM Plex Sans",Inter,"Segoe UI",sans-serif;font-size:clamp(28px,2.2vw,32px);line-height:1.2}.intro{margin:0 0 27px;color:#5b5f66;font-size:14px}.admin-card form{text-align:left}label{display:block;margin:0 0 6px;color:#1c1c1c;font-size:13px;font-weight:550}label:not(:first-child){margin-top:16px}.input-wrap{height:44px;padding:0 11px;display:flex;align-items:center;gap:10px;border:1px solid #dcd5c6;border-radius:10px;background:#fff}.input-wrap:focus-within{border-color:#0e1b2b;box-shadow:0 0 0 3px rgba(14,27,43,.1)}.input-wrap.invalid{border-color:#c96464}.input-wrap>svg,.reveal svg{width:17px;height:17px;flex:none;fill:none;stroke:#5b5f66;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.input-wrap input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#1c1c1c;font:inherit;font-size:14px}.input-wrap input::placeholder{color:#85888d}.reveal{width:30px;height:34px;display:grid;place-items:center;border:0;background:transparent;cursor:pointer}.field-error{display:block;margin-top:5px;color:#a83b3b;font-size:11px}.error-banner{margin-top:10px;padding:9px 11px;border:1px solid #f0cece;border-radius:8px;background:#fff5f4;color:#9d3434;font-size:12px;text-align:left}.submit{width:100%;height:44px;margin-top:20px;border:0;border-radius:10px;background:#0e1b2b;color:#faf9f6;font:650 14px "IBM Plex Sans",Inter,"Segoe UI",sans-serif;cursor:pointer}.submit:hover:not(:disabled){background:#1a2e47}.submit:disabled{opacity:.7;cursor:wait}.submit>span:last-child{margin-left:7px}.spinner{display:inline-block;width:14px;height:14px;margin-right:7px;border:2px solid rgba(255,255,255,.4);border-top-color:white;border-radius:50%;vertical-align:-2px;animation:spin .7s linear infinite}.reserved{margin:20px 0 0;color:#2e3b4e;font-size:12px}.reserved span{width:7px;height:7px}.user-access{margin:25px 0 0;color:#5b5f66;font-size:13px}.user-access a{color:#0e1b2b;font-weight:650;text-decoration:none}.user-access a:hover{text-decoration:underline;text-underline-offset:3px}.admin-mobile-header{display:none}
    .desktop-auth-header{display:none}
    @keyframes spin{to{transform:rotate(360deg)}}
    @media(max-width:1023px){.admin-page{min-height:100dvh;display:flex;flex-direction:column;background:#faf9f6}.hero-panel{height:clamp(300px,48vw,400px);min-height:0;flex:none;overflow:visible;isolation:isolate}.hero-image{display:none}.mobile-image{display:block;object-position:right center}.hero-overlay{background:linear-gradient(90deg,rgba(14,27,43,.9) 0%,rgba(14,27,43,.58) 55%,rgba(14,27,43,.14) 100%)}.admin-mobile-header{display:block;position:absolute;inset:0 0 auto;z-index:30}.hero-content{position:absolute;inset:64px 0 0;min-height:0;padding:18px 20px 22px;justify-content:flex-end}.hero-top,.description,.audit-note,.institution{display:none}.hero-copy{margin:0;max-width:100%}.section-label{margin-bottom:10px;font-size:11px;letter-spacing:1px}.hero-copy h1{max-width:14ch;margin:0;font-size:clamp(1.4rem,5vw,1.5rem);line-height:1.16}.form-panel{min-height:0;flex:1;padding:24px 20px 28px}.admin-card{width:min(100%,420px)}.intro{margin-bottom:22px}.input-wrap{height:46px}.admin-page>app-site-footer{margin-top:auto}}
    @media(max-width:390px){.hero-panel{height:300px}.form-panel{padding:22px 16px 24px}.admin-card h2{font-size:27px}.user-access{margin-top:19px}}
    @media(min-width:1024px){.admin-page{grid-template-rows:var(--auth-header-h,76px) minmax(0,1fr);min-height:100vh}.admin-page>.desktop-auth-header{grid-column:1/-1;grid-row:1;display:block;z-index:20}.admin-page>.hero-panel,.admin-page>.form-panel{grid-row:2;min-height:calc(100vh - var(--auth-header-h,76px))}.admin-page>.hero-panel{grid-column:1}.admin-page>.form-panel{grid-column:2}.admin-page .hero-content{min-height:calc(100vh - var(--auth-header-h,76px))}.admin-mobile-header{display:none}.admin-page>app-site-footer{position:fixed;right:0;bottom:0;width:48%;z-index:4}}
    @media(max-height:760px) and (min-width:1024px){.hero-content{padding-top:30px;padding-bottom:30px}.hero-top{gap:14px}.hero-copy{margin:14px 0}.section-label{margin-bottom:10px}.hero-copy h1{margin-bottom:10px;font-size:clamp(31px,3vw,42px)}.audit-note{margin-top:14px;padding-top:12px}.form-panel{padding-top:18px;padding-bottom:18px}.shield{margin-bottom:10px}.access-badge{margin-bottom:10px}.intro{margin-bottom:18px}.submit{margin-top:15px}.reserved{margin-top:15px}.user-access{margin-top:17px}}
    @media(prefers-reduced-motion:reduce){*,*::before,*:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
  `],
})
export class AdminLoginComponent {
  readonly transition = inject(AuthRouteTransitionService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly form = this.fb.nonNullable.group({email:['',[Validators.required,Validators.email]],password:['',Validators.required]});
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  submit(): void {
    if (this.form.invalid || this.loading()) { this.form.markAllAsTouched(); return; }
    this.errorMessage.set('');
    this.loading.set(true);
    this.auth.loginAdmin(this.form.getRawValue()).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => { void this.router.navigateByUrl('/admin/dashboard'); },
      error: (error: HttpErrorResponse) => { this.errorMessage.set(error.status === 401 ? 'Credenciales inválidas' : 'No fue posible iniciar sesión. Inténtalo de nuevo.'); },
    });
  }
}

