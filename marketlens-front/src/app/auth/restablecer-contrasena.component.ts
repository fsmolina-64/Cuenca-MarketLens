import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';
import { passwordStrength, passwordStrengthLabel, passwordsMatchValidator } from './password-helpers';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-restablecer-contrasena',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './restablecer-contrasena.component.html',
  styleUrl: './recuperacion.component.scss',
})
export class RestablecerContrasenaComponent {
  readonly images = IMAGES;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';
  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  }, { validators: passwordsMatchValidator });
  readonly loading = signal(false);
  readonly completed = signal(false);
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');

  get strength(): number { return passwordStrength(this.form.controls.password.value); }
  get strengthLabel(): string { return passwordStrengthLabel(this.strength); }
  get passwordsMatch(): boolean { return !this.form.hasError('passwordsMismatch'); }

  submit(): void {
    this.form.markAllAsTouched();
    if (!this.token || this.loading() || this.completed() || this.form.invalid) return;
    this.errorMessage.set('');
    this.loading.set(true);
    this.auth.restablecerContrasena(this.token, this.form.controls.password.value)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => this.completed.set(true),
        error: (error: HttpErrorResponse) => this.errorMessage.set(this.getErrorMessage(error)),
      });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    const text = Array.isArray(message) ? message.join(' ') : typeof message === 'string' ? message : '';
    if (/expirad/i.test(text)) return 'Este enlace ha expirado. Solicita uno nuevo para continuar.';
    if (/utilizad/i.test(text)) return 'Este enlace ya fue utilizado. Solicita uno nuevo si necesitas cambiar tu contraseña.';
    if (/token.*inválid|inválid.*token/i.test(text)) return 'El enlace no es válido. Solicita uno nuevo para continuar.';
    if (error.status === 400 && text) return text;
    return 'No se pudo restablecer la contraseña. Inténtalo de nuevo.';
  }
}
