import { Component, inject, Injectable, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { passwordStrength, passwordStrengthLabel, passwordsMatchValidator } from '../auth/password-helpers';
import { SiteHeaderComponent } from '../shared/site-header.component';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { AuthRouteTransitionService } from '../auth/auth-route-transition.service';

type RegistroDraft = {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
};

@Injectable({ providedIn: 'root' })
class RegistroDraftService {
  private draft?: RegistroDraft;

  save(draft: RegistroDraft): void { this.draft = draft; }
  take(): RegistroDraft | undefined {
    const draft = this.draft;
    this.draft = undefined;
    return draft;
  }
  clear(): void { this.draft = undefined; }
}

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.scss',
})
export class RegistroComponent implements OnInit {
  readonly transition = inject(AuthRouteTransitionService);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly draftService = inject(RegistroDraftService);
  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
    terms: [false, Validators.requiredTrue],
  }, { validators: passwordsMatchValidator });
  submitting = false;
  errorMessage = '';
  successMessage = '';
  showPassword = false;
  showConfirmPassword = false;

  ngOnInit(): void {
    const draft = this.draftService.take();
    if (draft) this.form.setValue(draft);
  }

  preserveDraft(): void {
    this.draftService.save(this.form.getRawValue());
  }

  get passwordStrength(): number {
    return passwordStrength(this.form.controls.password.value);
  }

  get strengthLabel(): string {
    return passwordStrengthLabel(this.passwordStrength);
  }

  get passwordsMatch(): boolean {
    return !this.form.hasError('passwordsMismatch');
  }

  submit(): void {
    this.form.markAllAsTouched();
    this.errorMessage = '';
    if (this.form.invalid || !this.passwordsMatch || this.submitting) return;
    this.draftService.clear();
    const { username, email, password } = this.form.getRawValue();
    this.submitting = true;
    this.auth.registro({ username, email, password }).subscribe({
      next: () => {
        this.submitting = false;
        void this.router.navigateByUrl('/explorar');
      },
      error: (error: HttpErrorResponse) => {
        this.submitting = false;
        this.errorMessage = error.status === 409
          ? 'Ese email o nombre de usuario ya está registrado. Prueba con otro.'
          : error.status === 0
            ? 'No pudimos conectar con el servidor. Inténtalo de nuevo.'
            : error.error?.message || 'No se pudo crear la cuenta. Revisa tus datos e inténtalo de nuevo.';
      },
    });
  }
}
