import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-solicitar-recuperacion',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './solicitar-recuperacion.component.html',
  styleUrl: './recuperacion.component.scss',
})
export class SolicitarRecuperacionComponent {
  readonly images = IMAGES;
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  readonly form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]] });
  readonly loading = signal(false);
  readonly sent = signal(false);
  readonly errorMessage = signal('');

  submit(): void {
    if (this.loading() || this.sent()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.errorMessage.set('');
    this.loading.set(true);
    this.auth.solicitarRecuperacion(this.form.controls.email.value)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        // No mostrar el cuerpo: en desarrollo incluye el token y revelarían información sensible.
        next: () => this.sent.set(true),
        error: (error: HttpErrorResponse) => {
          if (error.status === 400) {
            const message = error.error?.message;
            this.errorMessage.set(Array.isArray(message) ? message.join(' ') : typeof message === 'string' ? message : 'Revisa el formato del correo electrónico.');
          } else {
            this.errorMessage.set('No se pudo procesar la solicitud. Inténtalo de nuevo más tarde.');
          }
        },
      });
  }
}
