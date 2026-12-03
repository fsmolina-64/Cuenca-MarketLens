import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <main class="admin-shell">
      <header class="topbar">
        <a class="brand" href="/" aria-label="Cuenca MarketLens, inicio">
          <img class="admin-brand-mark" [src]="images.fotoPerfil" alt="" aria-hidden="true" />
          <span><strong>Cuenca MarketLens</strong><small>PLATAFORMA TERRITORIAL</small></span>
        </a>
        <span class="system-label"><i></i> CONSOLA DE ADMINISTRACIÓN</span>
      </header>

      <section class="login-layout" aria-labelledby="login-title">
        <div class="context-panel">
          <img class="page-cover" [src]="images.portadaFacebook" alt="Cuenca MarketLens: geoportal de El Cebollar" />
          <span class="eyebrow">ÁREA DE ACCESO CONTROLADO</span>
          <h1>Administración<br />de MarketLens</h1>
          <p>Acceso para gestionar usuarios, negocios y datos de la plataforma.</p>
          <div class="audit-note"><span class="audit-icon" aria-hidden="true">✓</span>
            <span><strong>Actividad administrativa registrada</strong><small>Las acciones administrativas quedan registradas.</small></span>
          </div>
          <div class="coordinate">CUENCA · AZUAY · ECUADOR <span>01</span></div>
        </div>

        <section class="login-card">
          <div class="card-heading">
            <span class="shield" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 19 6v5c0 4.8-3 8-7 10-4-2-7-5.2-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
            <span class="access-badge"><i></i> ACCESO ADMINISTRATIVO</span>
            <h2 id="login-title">Iniciar sesión</h2>
            <p>Ingresa tus credenciales de administrador.</p>
          </div>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <label for="email">Correo electrónico</label>
            <div class="input-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
              <input id="email" type="email" formControlName="email" autocomplete="username" placeholder="admin@tudominio.com" [attr.aria-invalid]="form.controls.email.invalid && form.controls.email.touched" />
            </div>
            @if (form.controls.email.touched && form.controls.email.invalid) { <small class="field-error">Ingresa un correo electrónico válido.</small> }

            <label for="password">Contraseña</label>
            <div class="input-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>
              <input id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password" autocomplete="current-password" placeholder="Ingresa tu contraseña" />
              <button class="reveal" type="button" (click)="showPassword.update(v => !v)" [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">
                @if (showPassword()) { <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 5 9 7a9.7 9.7 0 0 1-3.1 3.8M6.2 6.2C4.2 7.5 3 9.6 3 12c0 2 4 7 9 7 1.2 0 2.3-.3 3.3-.8"/></svg> } @else { <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12s3-7 9-7 9 7 9 7-3 7-9 7-9-7-9-7Z"/><circle cx="12" cy="12" r="3"/></svg> }
              </button>
            </div>
            @if (form.controls.password.touched && form.controls.password.invalid) { <small class="field-error">Ingresa tu contraseña.</small> }

            @if (errorMessage()) { <div class="error-banner" role="alert"><span aria-hidden="true">!</span>{{ errorMessage() }}</div> }

            <button class="submit" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner" aria-hidden="true"></span> Verificando… } @else { Continuar <span aria-hidden="true">→</span> }
            </button>
          </form>
          <div class="card-footer"><span class="lock-dot" aria-hidden="true"></span> Acceso reservado para administradores</div>
        </section>
      </section>

      <footer class="page-footer"><span>© 2026 Cuenca MarketLens</span><span>Plataforma de inteligencia territorial</span></footer>
    </main>
  `,
  styles: [`
    :host{display:block;min-height:100dvh;color:#f3f5f8;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
    *{box-sizing:border-box}.admin-shell{--navy:#14253B;--navy-deep:#0b192a;--line:rgba(190,207,227,.15);min-height:100dvh;display:flex;flex-direction:column;overflow:hidden;position:relative;background:radial-gradient(ellipse at 16% 72%,rgba(31,61,91,.48),transparent 48%),radial-gradient(ellipse at 90% 12%,rgba(31,54,78,.4),transparent 36%),var(--navy)}
    .admin-shell:before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.25;background-image:linear-gradient(rgba(177,197,218,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(177,197,218,.08) 1px,transparent 1px);background-size:44px 44px;mask-image:linear-gradient(to bottom,black,transparent 90%)}
    .topbar,.login-layout,.page-footer{position:relative;z-index:1}.topbar{height:76px;padding:0 clamp(22px,6vw,84px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line)}
    .brand{display:flex;align-items:center;gap:12px;color:inherit;text-decoration:none}.admin-brand-mark{width:36px;height:36px;border-radius:50%;object-fit:cover;background:#e7e1d3}.brand strong{display:block;font-size:13px;letter-spacing:.015em}.brand small{display:block;margin-top:3px;color:#8398af;font-size:9px;letter-spacing:.14em}.page-cover{display:block;width:min(100%,360px);height:auto;margin:0 0 30px;border:1px solid rgba(255,255,255,.2);border-radius:3px;background:#faf9f6}.system-label,.eyebrow{font-size:9px;font-weight:650;letter-spacing:.16em;color:#90a5bc}.system-label{display:flex;align-items:center;gap:9px}.system-label i,.access-badge i{width:6px;height:6px;border-radius:50%;background:#72b4a5;box-shadow:0 0 0 3px rgba(114,180,165,.12)}
    .login-layout{width:min(1080px,100%);flex:1;margin:auto;padding:64px 36px;display:grid;grid-template-columns:1fr minmax(320px,410px);align-items:center;gap:clamp(48px,10vw,140px)}.context-panel{max-width:450px}.eyebrow{color:#8ea7bf}.context-panel h1{font-size:clamp(36px,4vw,52px);line-height:1.12;letter-spacing:-.045em;font-weight:560;margin:22px 0 16px}.context-panel>p{max-width:380px;color:#a8b7c8;font-size:14px;line-height:1.8;margin:0}.audit-note{display:flex;align-items:center;gap:12px;border-top:1px solid var(--line);margin-top:42px;padding-top:20px}.audit-icon{width:27px;height:27px;display:grid;place-items:center;border:1px solid rgba(119,183,162,.4);border-radius:50%;color:#8ec7b5;font-size:13px}.audit-note strong,.audit-note small{display:block}.audit-note strong{font-size:11px;font-weight:570;color:#d4deea}.audit-note small{font-size:10px;color:#879bb1;margin-top:4px}.coordinate{display:flex;justify-content:space-between;margin-top:58px;color:#7088a1;font-size:9px;letter-spacing:.14em}.coordinate span{color:#8da2b8}
    .login-card{background:#f8f8f6;color:#17263a;border-radius:7px;box-shadow:0 22px 65px rgba(2,11,21,.3);overflow:hidden}.card-heading{text-align:center;padding:30px 30px 22px}.shield{margin:0 auto 17px;width:42px;height:42px;display:grid;place-items:center;border:1px solid #dce2e8;border-radius:50%;background:#fff}.shield svg{width:21px;fill:none;stroke:#1b3854;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.access-badge{display:inline-flex;align-items:center;gap:8px;color:#43586e;background:#e9edf0;padding:6px 9px;border-radius:3px;font-size:8px;font-weight:700;letter-spacing:.12em}.access-badge i{width:5px;height:5px;background:#668a81;box-shadow:none}.card-heading h2{font-size:23px;letter-spacing:-.035em;margin:13px 0 5px;font-weight:630}.card-heading p{font-size:12px;color:#748092;margin:0}.login-card form{padding:0 30px 25px}label{display:block;font-size:11px;font-weight:620;margin:0 0 7px;color:#304157}.input-wrap{height:44px;display:flex;align-items:center;gap:10px;background:#eef0f1;border:1px solid transparent;border-radius:4px;padding:0 12px;transition:border-color .14s,box-shadow .14s}.input-wrap:focus-within{border-color:#607e99;box-shadow:0 0 0 2px rgba(64,98,130,.12)}.input-wrap>svg{width:16px;flex:0 0 16px;fill:none;stroke:#687c90;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}input{min-width:0;flex:1;border:0;outline:none;background:transparent;color:#182a40;font:inherit;font-size:12px}input::placeholder{color:#9aa4ad}.reveal{border:0;background:none;color:#728197;padding:4px;cursor:pointer;display:grid;place-items:center}.reveal svg{width:17px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}label:not(:first-child){margin-top:18px}.field-error{display:block;color:#a53737;font-size:10px;margin-top:5px}.error-banner{margin-top:14px;padding:10px 11px;border-radius:4px;background:#f8e9e7;color:#8f302b;font-size:11px;line-height:1.45;display:flex;gap:8px}.error-banner span{font-weight:800}.submit{margin-top:21px;width:100%;height:44px;border:1px solid #10233a;border-radius:4px;background:#142b43;color:white;font-weight:620;font-size:12px;cursor:pointer;transition:background .14s,border-color .14s}.submit:hover:not(:disabled){background:#203d5c}.submit:focus-visible,.reveal:focus-visible{outline:2px solid #5d7896;outline-offset:2px}.submit:disabled{opacity:.68;cursor:wait}.submit>span:last-child{margin-left:6px}.spinner{display:inline-block;width:12px;height:12px;margin-right:7px;border:1.5px solid rgba(255,255,255,.35);border-top-color:white;border-radius:50%;vertical-align:-2px;animation:spin .6s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.card-footer{height:43px;border-top:1px solid #e7e8e6;background:#f1f2f0;display:flex;align-items:center;justify-content:center;gap:8px;color:#667589;font-size:10px}.lock-dot{width:6px;height:6px;border-radius:50%;background:#769b90}
    .page-footer{height:50px;padding:0 clamp(22px,6vw,84px);display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);color:#8093a7;font-size:9px;letter-spacing:.035em}
    @media(max-width:760px){.topbar{height:66px;padding:0 20px}.system-label{font-size:8px;letter-spacing:.09em}.login-layout{display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:30px;padding:42px 22px}.context-panel{max-width:410px;margin:0 auto;width:100%}.context-panel h1{font-size:34px;margin:15px 0 9px}.context-panel>p{font-size:12px}.audit-note{margin-top:18px;padding-top:14px}.coordinate{display:none}.login-card{width:min(100%,410px);margin:0 auto}.card-heading{padding-top:24px}.page-footer{height:auto;min-height:48px;padding:12px 20px;gap:10px;font-size:8px}.page-footer span:last-child{text-align:right}}
    @media(max-width:390px){.system-label{font-size:0}.system-label i{width:7px;height:7px}.login-layout{padding:30px 16px}.login-card form{padding:0 22px 22px}.card-heading{padding-left:20px;padding-right:20px}.card-heading h2{font-size:21px}.audit-note small{font-size:9px}}
    @media(prefers-reduced-motion:reduce){*,*:before,*:after{scroll-behavior:auto!important;animation-duration:.01ms!important;transition-duration:.01ms!important}}
  `],
})
export class AdminLoginComponent {
  readonly images = IMAGES;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.errorMessage.set('');
    this.loading.set(true);
    this.auth.loginAdmin(this.form.getRawValue()).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: () => {
        // TODO: cambiar a '/admin/dashboard' cuando se construya esa pantalla.
        void this.router.navigateByUrl('/');
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(error.status === 401 ? 'Credenciales inválidas' : 'No fue posible iniciar sesión. Inténtalo de nuevo.');
      },
    });
  }
}
