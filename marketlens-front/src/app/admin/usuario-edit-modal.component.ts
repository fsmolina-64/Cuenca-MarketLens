import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { RolUsuario, UsuarioAdmin, UsuarioUpdateResponse, UsuariosService } from './usuarios.service';

@Component({
  selector: 'app-usuario-edit-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="backdrop" (click)="closeOnBackdrop($event)">
      <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
        <header class="dialog-heading">
          <div><span class="eyebrow">ADMINISTRACIÓN / CUENTAS</span><h2 id="edit-user-title">Editar usuario</h2></div>
          <button type="button" class="close-button" aria-label="Cerrar formulario" [disabled]="saving()" (click)="closed.emit()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <label class="field">
            <span>Username</span>
            <input type="text" formControlName="username" maxlength="30" autocomplete="off" />
            @if (form.controls.username.touched && form.controls.username.invalid) {
              <small>El username debe tener entre 3 y 30 caracteres.</small>
            }
          </label>
          <label class="field">
            <span>Correo electrónico</span>
            <input type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.touched && form.controls.email.invalid) {
              <small>Ingresa un correo electrónico válido.</small>
            }
          </label>
          <label class="field">
            <span>Rol</span>
            <select formControlName="rol">
              <option value="USUARIO">Usuario</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </label>
          @if (errorMessage()) { <div class="error-message" role="alert">{{ errorMessage() }}</div> }
          <footer class="dialog-actions">
            <button type="button" class="cancel-button" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
            <button type="submit" class="save-button" [disabled]="saving()">{{ saving() ? 'Guardando…' : 'Guardar cambios' }}</button>
          </footer>
        </form>
      </section>
    </div>
  `,
  styles: [`
    :host { position:fixed; z-index:3000; inset:0; display:block; color:#1c1c1c; font-family:Inter,sans-serif; }
    * { box-sizing:border-box; }
    .backdrop { position:absolute; inset:0; display:grid; place-items:center; padding:20px; background:rgba(15,24,34,.55); }
    .dialog { width:min(100%,460px); padding:0 21px; border:1px solid #e8e5de; border-radius:6px; background:#faf9f6; box-shadow:0 20px 60px rgba(0,0,0,.22); }
    .dialog-heading { display:flex; align-items:center; justify-content:space-between; gap:15px; padding:18px 0 15px; border-bottom:1px solid #ece9e2; }
    .eyebrow { color:#7b838a; font-size:8px; font-weight:650; letter-spacing:.14em; }
    h2 { margin:5px 0 0; color:#14253b; font:600 18px 'IBM Plex Sans',sans-serif; }
    .close-button { width:30px; height:30px; border:1px solid #e2dfd8; border-radius:3px; background:transparent; color:#58616a; cursor:pointer; font-size:21px; line-height:1; }
    form { display:grid; gap:14px; padding:18px 0 0; }
    .field { display:grid; gap:6px; color:#44505c; font-size:10px; font-weight:550; }
    .field input,.field select { width:100%; min-height:38px; padding:8px 10px; border:1px solid #dfddd7; border-radius:3px; outline:0; background:#fff; color:#27394b; font:400 11px Inter,sans-serif; }
    .field input:focus,.field select:focus { border-color:#687f95; box-shadow:0 0 0 2px rgba(20,37,59,.08); }
    .field small { color:#a43e36; font-size:9px; font-weight:400; }
    .error-message { padding:9px 10px; border:1px solid #ead3d0; border-radius:3px; background:#fbefed; color:#8d3932; font-size:10px; line-height:1.5; }
    .dialog-actions { display:flex; justify-content:flex-end; gap:8px; margin:4px -21px 0; padding:12px 21px; border-top:1px solid #ece9e2; }
    .dialog-actions button { min-height:35px; padding:0 13px; border-radius:3px; cursor:pointer; font:550 10px Inter,sans-serif; }
    .cancel-button { border:1px solid #dedbd4; background:transparent; color:#4c5965; }
    .save-button { border:1px solid #14253b; background:#14253b; color:#fff; }
    .dialog-actions button:disabled,.close-button:disabled { opacity:.6; cursor:wait; }
    @media(max-width:600px) {
      .backdrop { display:flex; align-items:flex-end; padding:0; }
      .dialog { width:100%; padding-inline:17px; border-radius:8px 8px 0 0; }
      .dialog-actions { margin-inline:-17px; padding-inline:17px; }
      .dialog-actions button { min-height:40px; }
    }
    @media(prefers-reduced-motion:reduce) { *,*::before,*::after { transition-duration:.01ms!important; } }
  `],
})
export class UsuarioEditModalComponent {
  @Input({ required: true }) user!: UsuarioAdmin;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<UsuarioUpdateResponse>();

  private readonly fb = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  private request?: Subscription;
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30)]],
    email: ['', [Validators.required, Validators.email]],
    rol: this.fb.nonNullable.control<RolUsuario>('USUARIO'),
  });

  ngOnInit(): void {
    this.form.setValue({
      username: this.user.username,
      email: this.user.email,
      rol: this.user.rol,
    });
  }

  ngOnDestroy(): void {
    this.request?.unsubscribe();
  }

  closeOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving()) this.closed.emit();
  }

  save(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const values = this.form.getRawValue();
    const changes: { username?: string; email?: string; rol?: RolUsuario } = {};
    if (values.username !== this.user.username) changes.username = values.username.trim();
    if (values.email !== this.user.email) changes.email = values.email.trim();
    if (values.rol !== this.user.rol) changes.rol = values.rol;

    if (!Object.keys(changes).length) {
      this.closed.emit();
      return;
    }

    this.errorMessage.set('');
    this.saving.set(true);
    this.request = this.usuariosService.updateUsuario(this.user.id, changes).subscribe({
      next: (response) => {
        this.saving.set(false);
        this.saved.emit(response);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar usuarios.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudieron guardar los cambios del usuario.';
  }
}
