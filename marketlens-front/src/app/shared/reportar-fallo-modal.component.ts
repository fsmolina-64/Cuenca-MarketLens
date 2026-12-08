import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, OnDestroy, Output, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ReportesFalloService, TipoFallo } from './reportes-fallo.service';

@Component({
  selector: 'app-reportar-fallo-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="backdrop" (click)="closeOnBackdrop($event)">
      <section class="dialog" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <header class="dialog-header">
          <div>
            <h2 id="report-title">Reportar un fallo</h2>
            <p>Cuéntanos qué salió mal para poder solucionarlo.</p>
          </div>
          <button type="button" class="close-button" aria-label="Cerrar" [disabled]="sending()" (click)="closed.emit()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label class="field">
            <span>Tipo de fallo <b>*</b></span>
            <select formControlName="tipo">
              <option value="">Selecciona una categoría...</option>
              <option value="ERROR_DATOS">Error de datos incorrectos</option>
              <option value="FALLA_TECNICA">Falla técnica del sistema</option>
              <option value="PROBLEMA_DISENO">Problema de diseño o visualización</option>
              <option value="OTRO">Otro</option>
            </select>
            @if (form.controls.tipo.touched && form.controls.tipo.invalid) {
              <small>Selecciona un tipo de fallo.</small>
            }
          </label>
          <label class="field description-field">
            <span>Descripción <b>*</b></span>
            <textarea rows="5" formControlName="descripcion" maxlength="1000" placeholder="Describe el problema con el mayor detalle posible..."></textarea>
            <small class="char-count">{{ form.controls.descripcion.value.length }} / 1000</small>
            @if (form.controls.descripcion.touched && form.controls.descripcion.invalid) {
              <small class="error-text">La descripción es obligatoria.</small>
            }
          </label>
          @if (errorMessage()) { <div class="error-message" role="alert">{{ errorMessage() }}</div> }
          @if (successMessage()) { <div class="success-message" role="status">{{ successMessage() }}</div> }
          <footer class="dialog-footer">
            <button type="button" class="cancel-button" [disabled]="sending()" (click)="closed.emit()">Cancelar</button>
            <button type="submit" class="save-button" [disabled]="sending()">
              {{ sending() ? 'Enviando…' : 'Enviar reporte' }}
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
    .dialog { width: min(100%, 440px); max-height: min(92dvh, 680px); overflow: auto; border: 1px solid #e8e5de; border-radius: 6px; background: #faf9f6; box-shadow: 0 20px 60px rgba(0,0,0,.22); }
    .dialog-header { position: sticky; z-index: 2; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 17px 21px; border-bottom: 1px solid #ece9e2; background: #faf9f6; }
    h2 { margin: 0; color: #14253b; font: 600 18px 'IBM Plex Sans', sans-serif; }
    .dialog-header p { margin: 5px 0 0; color: #7b8083; font-size: 9px; line-height: 1.45; }
    .close-button { width: 31px; height: 31px; flex: 0 0 auto; border: 1px solid #e2dfd8; border-radius: 3px; background: transparent; color: #58616a; cursor: pointer; font-size: 21px; line-height: 1; }
    form { padding: 18px 21px 0; }
    .field { min-width: 0; display: grid; align-content: start; gap: 6px; margin-bottom: 14px; color: #44505c; font-size: 10px; font-weight: 550; }
    .field > span { display: flex; align-items: baseline; gap: 6px; }
    .field b { color: #a5433a; font-size: 9px; }
    select, textarea { width: 100%; min-height: 36px; padding: 8px 10px; border: 1px solid #dfddd7; border-radius: 3px; outline: none; background: #fff; color: #27394b; font: 400 11px Inter, sans-serif; }
    textarea { min-height: 84px; resize: vertical; line-height: 1.5; }
    select:focus, textarea:focus { border-color: #687f95; box-shadow: 0 0 0 2px rgba(20,37,59,.08); }
    .field small { color: #a43e36; font-size: 9px; font-weight: 400; line-height: 1.4; }
    .char-count { display: block; margin-top: 4px; color: #8a8d8c !important; font-size: 9px; text-align: right; }
    .error-text { color: #a43e36; font-size: 9px; }
    .error-message { margin-top: 14px; padding: 9px 10px; border: 1px solid #ead3d0; border-radius: 3px; background: #fbefed; color: #8d3932; font-size: 10px; line-height: 1.5; }
    .success-message { margin-top: 14px; padding: 9px 10px; border: 1px solid #d5e4d7; border-radius: 3px; background: #edf5ee; color: #42634b; font-size: 10px; }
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
      .dialog-footer { margin-inline: -16px; padding-inline: 16px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } }
  `],
})
export class ReportarFalloModalComponent implements OnDestroy {
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly sent = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  private readonly reportesFallo = inject(ReportesFalloService);
  private readonly subscriptions = new Subscription();
  private closeTimeout?: number;
  readonly sending = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly form = this.fb.group({
    tipo: this.fb.nonNullable.control<TipoFallo | ''>('', Validators.required),
    descripcion: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.pattern(/\S/),
      Validators.maxLength(1000),
    ]),
  });

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.closeTimeout !== undefined) window.clearTimeout(this.closeTimeout);
  }

  closeOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.sending()) this.closed.emit();
  }

  submit(): void {
    if (this.sending()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const values = this.form.getRawValue();
    if (values.tipo === '') return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.sending.set(true);
    this.subscriptions.add(this.reportesFallo.crearReporte({
      tipo: values.tipo,
      descripcion: values.descripcion.trim(),
    }).subscribe({
      next: () => {
        this.sending.set(false);
        this.successMessage.set('Gracias, tu reporte fue enviado.');
        this.closeTimeout = window.setTimeout(() => this.sent.emit(), 1200);
      },
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    }));
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudo enviar el reporte. Inténtalo nuevamente.';
  }
}
