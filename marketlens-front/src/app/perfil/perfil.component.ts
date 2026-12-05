import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import { ActualizarPerfil, AuthService, UsuarioPerfil } from '../auth/auth.service';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [GeoportalHeaderComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss',
})
export class PerfilComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
    email: ['', [Validators.required, Validators.email]],
    currentPassword: [''],
    newPassword: ['', Validators.minLength(8)],
    confirmPassword: [''],
  });
  readonly profile = signal<UsuarioPerfil | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly profileMessage = signal('');
  readonly profileError = signal('');
  readonly passwordMessage = signal('');
  readonly passwordError = signal('');
  readonly passwordSubmitted = signal(false);

  private originalProfile: UsuarioPerfil | null = null;

  ngOnInit(): void {
    this.auth.obtenerPerfil().subscribe({
      next: (profile) => {
        this.originalProfile = profile;
        this.profile.set(profile);
        this.form.patchValue({ username: profile.username, email: profile.email });
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(error.status === 401
          ? 'Tu sesión no es válida. Inicia sesión para consultar tu perfil.'
          : 'No se pudo cargar el perfil. Inténtalo de nuevo más tarde.');
        this.loading.set(false);
      },
    });
  }

  initials(username: string): string {
    return username.slice(0, 2).toLocaleUpperCase('es-EC');
  }

  roleLabel(role: string): string {
    return role === 'ADMIN' ? 'Administrador' : 'Usuario';
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Fecha no disponible';
    return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  resetFields(): void {
    if (!this.originalProfile) return;
    this.form.reset({
      username: this.originalProfile.username,
      email: this.originalProfile.email,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    this.passwordSubmitted.set(false);
    this.clearFeedback();
  }

  saveChanges(): void {
    const original = this.originalProfile;
    if (!original || this.saving()) return;

    this.clearFeedback();
    this.passwordSubmitted.set(true);

    const values = this.form.getRawValue();
    const profileChanges: ActualizarPerfil = {};
    if (values.username !== original.username) profileChanges.username = values.username;
    if (values.email !== original.email) profileChanges.email = values.email;
    const profileChanged = Object.keys(profileChanges).length > 0;
    const validProfile = this.form.controls.username.valid && this.form.controls.email.valid;

    if (profileChanged && !validProfile) {
      this.profileError.set('Revisa el nombre de usuario y el correo electrónico.');
    }

    const passwordFields = [values.currentPassword, values.newPassword, values.confirmPassword];
    const passwordRequested = passwordFields.some((value) => value.length > 0);
    let passwordValid = false;
    if (passwordRequested) {
      if (passwordFields.some((value) => value.length === 0)) {
        this.passwordError.set('Completa los tres campos para cambiar la contraseña.');
      } else if (values.newPassword.length < 8) {
        this.passwordError.set('La nueva contraseña debe tener al menos 8 caracteres.');
      } else if (values.newPassword !== values.confirmPassword) {
        this.passwordError.set('La confirmación no coincide con la nueva contraseña.');
      } else {
        passwordValid = true;
      }
    }

    const saveProfile = profileChanged && validProfile;
    const savePassword = passwordRequested && passwordValid;
    if (!saveProfile && !savePassword) {
      if (!profileChanged && !passwordRequested) this.profileMessage.set('No hay cambios para guardar.');
      return;
    }

    this.saving.set(true);
    let pending = Number(saveProfile) + Number(savePassword);
    let passwordUpdated = false;
    const finish = () => {
      pending -= 1;
      if (pending !== 0) return;
      if (!passwordUpdated) {
        this.saving.set(false);
        return;
      }

      this.auth.obtenerPerfil()
        .pipe(finalize(() => this.saving.set(false)))
        .subscribe({
          next: (updated) => {
            this.originalProfile = updated;
            this.profile.set(updated);
          },
          error: () => this.profileError.set('La contraseña se actualizó, pero no se pudo refrescar la fecha del perfil.'),
        });
    };

    if (saveProfile) {
      this.auth.actualizarPerfil(profileChanges)
        .pipe(finalize(finish))
        .subscribe({
          next: (updated) => {
            this.originalProfile = updated;
            this.profile.set(updated);
            this.form.patchValue({ username: updated.username, email: updated.email });
            this.profileMessage.set('La información de usuario se actualizó correctamente.');
          },
          error: (error: HttpErrorResponse) => {
            this.profileError.set(error.status === 409
              ? 'Ese nombre de usuario o correo ya está en uso.'
              : 'No se pudo actualizar la información de usuario.');
          },
        });
    }

    if (savePassword) {
      this.auth.cambiarContrasena({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      })
        .pipe(finalize(finish))
        .subscribe({
          next: () => {
            passwordUpdated = true;
            this.form.patchValue({ currentPassword: '', newPassword: '', confirmPassword: '' });
            this.passwordSubmitted.set(false);
            this.passwordMessage.set('La contraseña se actualizó correctamente.');
          },
          error: (error: HttpErrorResponse) => {
            this.passwordError.set(error.status === 401
              ? 'La contraseña actual no coincide.'
              : 'No se pudo cambiar la contraseña.');
          },
        });
    }
  }

  private clearFeedback(): void {
    this.profileMessage.set('');
    this.profileError.set('');
    this.passwordMessage.set('');
    this.passwordError.set('');
  }
}
