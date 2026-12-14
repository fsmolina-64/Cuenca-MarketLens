import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ActualizarPerfil, AuthService, UsuarioPerfil } from '../auth/auth.service';

type EditMode = 'username' | 'email' | 'foto' | 'password' | null;

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.scss',
})
export class PerfilComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(30), Validators.pattern(/^[a-zA-Z0-9_]+$/)]],
    email: ['', [Validators.required, Validators.email]],
    fotoPerfil: [''],
    currentPassword: [''],
    newPassword: ['', Validators.minLength(8)],
    confirmPassword: [''],
  });
  readonly profile = signal<UsuarioPerfil | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal<EditMode>(null);
  readonly profileMessage = signal('');
  readonly profileError = signal('');
  readonly passwordMessage = signal('');
  readonly passwordError = signal('');
  readonly cooldownMessage = signal('');
  readonly fotoPreview = signal<string | null>(null);

  originalProfile: UsuarioPerfil | null = null;

  ngOnInit(): void {
    this.auth.obtenerPerfil().subscribe({
      next: (profile) => {
        this.originalProfile = profile;
        this.profile.set(profile);
        this.form.patchValue({
          username: profile.username,
          email: profile.email,
          fotoPerfil: profile.fotoPerfil ?? '',
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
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

  ngOnDestroy(): void {
    const preview = this.fotoPreview();
    if (preview) URL.revokeObjectURL(preview);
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
    this.form.patchValue({
      username: this.originalProfile.username,
      email: this.originalProfile.email,
      fotoPerfil: this.originalProfile.fotoPerfil ?? '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    this.clearFeedback();
  }

  private setSaving(mode: EditMode, value: boolean): void {
    if (value) this.saving.set(mode);
    else if (this.saving() === mode) this.saving.set(null);
  }

  saveUsername(): void {
    const original = this.originalProfile;
    if (!original) return;
    this.clearFeedback();
    this.saving.set('username');

    const values = this.form.getRawValue();
    const newUsername = values.username.trim();
    if (!newUsername || newUsername === original.username) {
      this.saving.set(null);
      this.profileMessage.set('No hay cambios en el nombre de usuario.');
      return;
    }

    if (!this.form.controls.username.valid) {
      this.profileError.set('Usa entre 3 y 30 caracteres: letras, números o guion bajo.');
      this.saving.set(null);
      return;
    }

    const dto: ActualizarPerfil = { username: newUsername };
    this.auth.actualizarPerfil(dto).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: (updated) => {
        this.originalProfile = updated;
        this.profile.set(updated);
        this.form.patchValue({ username: updated.username });
        this.emitirActualizacionPerfil(updated);
        this.profileMessage.set('Nombre de usuario actualizado.');
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 400 && error.error?.message) {
          this.cooldownMessage.set(error.error.message);
          this.profileError.set('');
        } else if (error.status === 409) {
          this.profileError.set('Ese nombre de usuario ya está en uso.');
        } else {
          this.profileError.set('No se pudo actualizar el nombre de usuario.');
        }
      },
    });
  }

  saveEmail(): void {
    const original = this.originalProfile;
    if (!original) return;
    this.clearFeedback();
    this.saving.set('email');

    const values = this.form.getRawValue();
    const newEmail = values.email.trim();
    if (!newEmail || newEmail === original.email) {
      this.saving.set(null);
      this.profileMessage.set('No hay cambios en el correo electrónico.');
      return;
    }

    if (!this.form.controls.email.valid) {
      this.profileError.set('Ingresa un correo electrónico válido.');
      this.saving.set(null);
      return;
    }

    const dto: ActualizarPerfil = { email: newEmail };
    this.auth.actualizarPerfil(dto).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: (updated) => {
        this.originalProfile = updated;
        this.profile.set(updated);
        this.form.patchValue({ email: updated.email });
        this.profileMessage.set('Correo electrónico actualizado.');
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) {
          this.profileError.set('Ese correo ya está registrado.');
        } else {
          this.profileError.set('No se pudo actualizar el correo.');
        }
      },
    });
  }

  onFotoFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.clearFeedback();
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.profileError.set('La imagen debe ser jpg, png o webp.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.profileError.set('La imagen supera los 2MB permitidos.');
      return;
    }

    const anterior = this.fotoPreview();
    if (anterior) URL.revokeObjectURL(anterior);
    this.fotoPreview.set(URL.createObjectURL(file));
    this.saving.set('foto');

    this.auth.subirFotoPerfil(file).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: (updated) => {
        this.originalProfile = updated;
        this.profile.set(updated);
        this.form.patchValue({ fotoPerfil: updated.fotoPerfil ?? '' });
        const preview = this.fotoPreview();
        if (preview) URL.revokeObjectURL(preview);
        this.fotoPreview.set(null);
        this.emitirActualizacionPerfil(updated);
        this.profileMessage.set('Foto de perfil actualizada.');
      },
      error: (error: HttpErrorResponse) => {
        const message = error.error?.message;
        this.profileError.set(Array.isArray(message)
          ? message.join(' ')
          : typeof message === 'string'
            ? message
            : 'No se pudo subir la foto de perfil. Intenta nuevamente.');
      },
    });
  }

  removeFotoPerfil(): void {
    const original = this.originalProfile;
    if (!original?.fotoPerfil || this.saving() === 'foto') return;
    this.clearFeedback();
    this.saving.set('foto');
    this.auth.actualizarPerfil({ fotoPerfil: null }).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: (updated) => {
        this.originalProfile = updated;
        this.profile.set(updated);
        this.form.patchValue({ fotoPerfil: '' });
        this.emitirActualizacionPerfil(updated);
        this.profileMessage.set('Foto de perfil eliminada.');
      },
      error: () => this.profileError.set('No se pudo eliminar la foto de perfil.'),
    });
  }

  saveFotoPerfil(): void {
    const original = this.originalProfile;
    if (!original) return;
    this.clearFeedback();
    this.saving.set('foto');

    const values = this.form.getRawValue();
    const nuevaFoto = values.fotoPerfil.trim() || null;
    if (nuevaFoto === original.fotoPerfil) {
      this.saving.set(null);
      this.profileMessage.set('No hay cambios en la foto de perfil.');
      return;
    }

    const dto: ActualizarPerfil = { fotoPerfil: nuevaFoto };
    this.auth.actualizarPerfil(dto).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: (updated) => {
        this.originalProfile = updated;
        this.profile.set(updated);
        this.form.patchValue({ fotoPerfil: updated.fotoPerfil ?? '' });
        this.emitirActualizacionPerfil(updated);
        this.profileMessage.set('Foto de perfil actualizada.');
      },
      error: () => {
        this.profileError.set('No se pudo actualizar la foto de perfil.');
      },
    });
  }

  savePassword(): void {
    const values = this.form.getRawValue();
    this.clearFeedback();
    this.saving.set('password');

    const passwordFields = [values.currentPassword, values.newPassword, values.confirmPassword];
    const passwordRequested = passwordFields.some((value) => value.length > 0);

    if (!passwordRequested) {
      this.saving.set(null);
      this.passwordError.set('Completa los tres campos para cambiar la contraseña.');
      return;
    }
    if (passwordFields.some((value) => value.length === 0)) {
      this.passwordError.set('Completa los tres campos para cambiar la contraseña.');
      this.saving.set(null);
      return;
    }
    if (values.newPassword.length < 8) {
      this.passwordError.set('La nueva contraseña debe tener al menos 8 caracteres.');
      this.saving.set(null);
      return;
    }
    if (values.newPassword !== values.confirmPassword) {
      this.passwordError.set('La confirmación no coincide con la nueva contraseña.');
      this.saving.set(null);
      return;
    }

    this.auth.cambiarContrasena({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    }).pipe(finalize(() => this.saving.set(null))).subscribe({
      next: () => {
        this.form.patchValue({ currentPassword: '', newPassword: '', confirmPassword: '' });
        this.passwordMessage.set('La contraseña se actualizó correctamente.');
      },
      error: (error: HttpErrorResponse) => {
        const message = error.error?.message;
        this.passwordError.set(Array.isArray(message)
          ? message.join(' ')
          : typeof message === 'string'
            ? message
            : 'No se pudo cambiar la contraseña.');
      },
    });
  }

  private emitirActualizacionPerfil(updated: UsuarioPerfil): void {
    window.dispatchEvent(new CustomEvent('marketlens-perfil-actualizado', { detail: updated }));
  }

  private clearFeedback(): void {
    this.profileMessage.set('');
    this.profileError.set('');
    this.passwordMessage.set('');
    this.passwordError.set('');
    this.cooldownMessage.set('');
  }
}
