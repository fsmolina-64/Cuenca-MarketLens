import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { CategoriaAdmin, CategoriaWrite, DirectorioService, TipoNegocio } from '../directorio/directorio.service';

@Component({
  selector: 'app-categoria-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="backdrop" (click)="closeOnBackdrop($event)">
      <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="category-form-title">
        <header class="dialog-header">
          <div>
            <span class="eyebrow">ADMINISTRACIÓN / EL CEBOLLAR</span>
            <h2 id="category-form-title">{{ category ? 'Editar categoría' : 'Agregar categoría' }}</h2>
          </div>
          <button type="button" class="close-button" aria-label="Cerrar formulario" [disabled]="saving()" (click)="closed.emit()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <label class="field full">
              <span>Nombre <b>*</b></span>
              <input type="text" formControlName="nombre" maxlength="80" autocomplete="off" />
              @if (form.controls.nombre.touched && form.controls.nombre.invalid) { <small>Ingresa un nombre de hasta 80 caracteres.</small> }
            </label>
            <label class="field">
              <span>Tipo <b>*</b></span>
              <select formControlName="tipo">
                <option value="">Selecciona el tipo</option>
                <option value="COMERCIO">Comercio</option>
                <option value="SERVICIO">Servicio</option>
              </select>
              @if (form.controls.tipo.touched && form.controls.tipo.invalid) { <small>Selecciona un tipo.</small> }
              @if (typeLocked()) { <small>No se puede cambiar el tipo: esta categoría tiene negocios asignados.</small> }
            </label>
            <label class="field">
              <span>Grupo <em>Opcional</em></span>
              <input type="text" formControlName="grupo" maxlength="80" autocomplete="off" />
            </label>
            @if (category) {
              <label class="active-field full">
                <input type="checkbox" formControlName="activo" />
                <span>Categoría activa</span>
              </label>
            }
          </div>
          @if (errorMessage()) { <div class="error-message" role="alert">{{ errorMessage() }}</div> }
          <footer class="dialog-footer">
            <button type="button" class="cancel-button" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
            <button type="submit" class="save-button" [disabled]="saving()">
              {{ saving() ? 'Guardando…' : category ? 'Guardar cambios' : 'Crear categoría' }}
            </button>
          </footer>
        </form>
      </section>
    </div>
  `,
  styles: [`
    :host { position: fixed; z-index: 2500; inset: 0; display: block; color: #1c1c1c; font-family: Inter, sans-serif; }
    * { box-sizing: border-box; }
    .backdrop { position: absolute; inset: 0; display: grid; place-items: center; padding: 22px; background: rgba(15,24,34,.55); }
    .dialog { width: min(100%, 520px); max-height: min(92dvh, 680px); overflow: auto; border: 1px solid #e8e5de; border-radius: 6px; background: #faf9f6; box-shadow: 0 20px 60px rgba(0,0,0,.22); }
    .dialog-header { position: sticky; z-index: 2; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 17px 21px; border-bottom: 1px solid #ece9e2; background: #faf9f6; }
    .eyebrow { color: #7b838a; font-size: 8px; font-weight: 650; letter-spacing: .14em; }
    h2 { margin: 5px 0 0; color: #14253b; font: 600 18px 'IBM Plex Sans', sans-serif; }
    .close-button { width: 31px; height: 31px; border: 1px solid #e2dfd8; border-radius: 3px; background: transparent; color: #58616a; cursor: pointer; font-size: 21px; line-height: 1; }
    form { padding: 18px 21px 0; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 15px; }
    .full { grid-column: 1 / -1; }
    .field { min-width: 0; display: grid; align-content: start; gap: 6px; color: #44505c; font-size: 10px; font-weight: 550; }
    .field > span { display: flex; align-items: baseline; gap: 6px; }
    .field b { color: #a5433a; font-size: 9px; }
    .field em { color: #8a8d8c; font-size: 9px; font-style: normal; font-weight: 400; }
    input, select { width: 100%; min-height: 36px; padding: 8px 10px; border: 1px solid #dfddd7; border-radius: 3px; outline: none; background: #fff; color: #27394b; font: 400 11px Inter, sans-serif; }
    input:focus, select:focus { border-color: #687f95; box-shadow: 0 0 0 2px rgba(20,37,59,.08); }
    .field small { color: #a43e36; font-size: 9px; font-weight: 400; line-height: 1.4; }
    select:disabled { background: #f0efeb; color: #73777b; cursor: not-allowed; }
    .active-field { display: flex; align-items: center; gap: 8px; color: #5b5f66; font-size: 10px; }
    .active-field input { width: 14px; min-height: 14px; accent-color: #14253b; }
    .error-message { margin-top: 14px; padding: 9px 10px; border: 1px solid #ead3d0; border-radius: 3px; background: #fbefed; color: #8d3932; font-size: 10px; line-height: 1.5; }
    .dialog-footer { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 8px; margin: 18px -21px 0; padding: 12px 21px; border-top: 1px solid #ece9e2; background: #faf9f6; }
    .dialog-footer button { min-height: 35px; padding: 0 13px; border-radius: 3px; cursor: pointer; font: 550 10px Inter, sans-serif; }
    .cancel-button { border: 1px solid #dedbd4; background: transparent; color: #4c5965; }
    .save-button { border: 1px solid #14253b; background: #14253b; color: #fff; }
    .dialog-footer button:disabled, .close-button:disabled { opacity: .6; cursor: wait; }
    @media (max-width: 767px) {
      .backdrop { display: block; padding: 0; }
      .dialog { width: 100%; height: 100dvh; max-height: 100dvh; border: 0; border-radius: 0; }
      .dialog-header { padding: 15px 16px; }
      form { padding: 15px 16px 0; }
      .form-grid { gap: 12px 10px; }
      .dialog-footer { margin-inline: -16px; padding-inline: 16px; }
    }
    @media (max-width: 375px) { .form-grid { grid-template-columns: 1fr; } .field { grid-column: 1 / -1; } }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } }
  `],
})
export class CategoriaFormModalComponent implements OnInit, OnDestroy {
  @Input() category: CategoriaAdmin | null = null;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly directorio = inject(DirectorioService);
  private readonly subscriptions = new Subscription();
  readonly saving = signal(false);
  readonly errorMessage = signal('');
  readonly typeLocked = signal(false);

  readonly form = this.fb.group({
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(80)]),
    tipo: this.fb.nonNullable.control<TipoNegocio | ''>('', Validators.required),
    grupo: this.fb.nonNullable.control('', Validators.maxLength(80)),
    activo: this.fb.nonNullable.control(true),
  });

  ngOnInit(): void {
    if (!this.category) return;
    this.typeLocked.set(this.category.negociosAsignados > 0);
    this.form.patchValue({
      nombre: this.category.nombre,
      tipo: this.category.tipo,
      grupo: this.category.grupo ?? '',
      activo: this.category.activo,
    });
    if (this.typeLocked()) this.form.controls.tipo.disable();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  closeOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving()) this.closed.emit();
  }

  save(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const values = this.form.getRawValue();
    if (values.tipo !== 'COMERCIO' && values.tipo !== 'SERVICIO') return;

    let payload: CategoriaWrite;
    if (this.category) {
      payload = {
        nombre: values.nombre.trim(),
        tipo: values.tipo,
        grupo: values.grupo.trim() || null,
        activo: values.activo,
      };
    } else {
      payload = {
        nombre: values.nombre.trim(),
        tipo: values.tipo,
        grupo: values.grupo.trim() || undefined,
      };
    }

    this.errorMessage.set('');
    this.saving.set(true);
    const request = this.category
      ? this.directorio.updateCategoria(this.category.id, payload)
      : this.directorio.createCategoria(payload);
    this.subscriptions.add(request.subscribe({
      next: () => {
        this.saving.set(false);
        this.saved.emit();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    }));
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar categorías.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudo guardar la categoría. Revisa los datos e inténtalo nuevamente.';
  }
}
