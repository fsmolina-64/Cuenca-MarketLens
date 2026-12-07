import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import * as L from 'leaflet';
import { CategoriaNegocio, DirectorioService, Negocio, NegocioWrite } from '../directorio/directorio.service';

const EL_CEBOLLAR: L.LatLngExpression = [-2.8834, -79.0165];

type NegocioContacto = {
  telefono?: string | null;
  whatsapp?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  sitioWeb?: string | null;
};

@Component({
  selector: 'app-negocio-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="backdrop" (click)="closeOnBackdrop($event)">
      <section class="dialog" role="dialog" aria-modal="true" [attr.aria-labelledby]="'business-form-title'">
        <header class="dialog-header">
          <div><span class="eyebrow">ADMINISTRACIÓN / EL CEBOLLAR</span><h2 id="business-form-title">{{ business ? 'Editar negocio' : 'Agregar negocio' }}</h2></div>
          <button type="button" class="close-button" aria-label="Cerrar formulario" [disabled]="saving()" (click)="closed.emit()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="save()" novalidate>
          <div class="form-grid">
            <label class="field full">
              <span>Nombre <b>*</b></span>
              <input type="text" formControlName="nombre" maxlength="160" autocomplete="off" />
              @if (form.controls.nombre.touched && form.controls.nombre.invalid) { <small>El nombre es obligatorio.</small> }
            </label>
            <label class="field full">
              <span>Categoría <b>*</b></span>
              <select formControlName="categoriaId">
                <option value="">Selecciona una categoría</option>
                @for (category of categories; track category.id) { <option [value]="category.id">{{ category.nombre }} · {{ category.tipo === 'COMERCIO' ? 'Comercio' : 'Servicio' }}</option> }
              </select>
              @if (form.controls.categoriaId.touched && form.controls.categoriaId.invalid) { <small>Selecciona una categoría disponible.</small> }
            </label>
            <label class="field full">
              <span>Descripción <em>Opcional</em></span>
              <textarea rows="3" formControlName="descripcion" maxlength="1000"></textarea>
            </label>
            <label class="field full">
              <span>Dirección <em>Opcional</em></span>
              <input type="text" formControlName="direccion" maxlength="240" autocomplete="street-address" />
            </label>
            <div class="map-field full">
              <div class="map-label"><span>Ubicación <b>*</b></span><small>Selecciona un punto en el mapa o ingresa las coordenadas. El mapa está centrado en El Cebollar; puedes elegir cualquier ubicación.</small></div>
              <div #mapElement class="location-map" role="application" aria-label="Selector de ubicación"></div>
            </div>
            <label class="field">
              <span>Latitud <b>*</b></span>
              <input type="number" step="any" formControlName="lat" (change)="syncMarkerFromForm()" />
            </label>
            <label class="field">
              <span>Longitud <b>*</b></span>
              <input type="number" step="any" formControlName="lng" (change)="syncMarkerFromForm()" />
            </label>
            @if (business) {
              <label class="visibility-field full">
                <input type="checkbox" formControlName="oculto" />
                <span>Negocio oculto para usuarios</span>
              </label>
            }
            <h3 class="field full">Contacto (opcional)</h3>
            <label class="field">
              <span>Teléfono <em>Opcional</em></span>
              <input type="text" formControlName="telefono" maxlength="20" autocomplete="off" />
            </label>
            <label class="field">
              <span>WhatsApp <em>Opcional</em></span>
              <input type="text" formControlName="whatsapp" maxlength="20" autocomplete="off" />
            </label>
            <label class="field">
              <span>Facebook <em>Opcional</em></span>
              <input type="text" formControlName="facebook" maxlength="255" autocomplete="off" placeholder="https://facebook.com/tunegocio" />
            </label>
            <label class="field">
              <span>Instagram <em>Opcional</em></span>
              <input type="text" formControlName="instagram" maxlength="255" autocomplete="off" placeholder="https://instagram.com/tunegocio" />
            </label>
            <label class="field full">
              <span>Sitio web <em>Opcional</em></span>
              <input type="text" formControlName="sitioWeb" maxlength="255" autocomplete="off" placeholder="https://tunegocio.com" />
            </label>
          </div>
          @if (errorMessage()) { <div class="error-message" role="alert">{{ errorMessage() }}</div> }
          <footer class="dialog-footer">
            <button type="button" class="cancel-button" [disabled]="saving()" (click)="closed.emit()">Cancelar</button>
            <button type="submit" class="save-button" [disabled]="saving() || categories.length === 0">
              {{ saving() ? 'Guardando…' : business ? 'Guardar cambios' : 'Crear negocio' }}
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
    .dialog { width: min(100%, 620px); max-height: min(92dvh, 800px); overflow: auto; border: 1px solid #e8e5de; border-radius: 6px; background: #faf9f6; box-shadow: 0 20px 60px rgba(0,0,0,.22); }
    .dialog-header { position: sticky; z-index: 2; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 17px 21px; border-bottom: 1px solid #ece9e2; background: #faf9f6; }
    .eyebrow { color: #7b838a; font-size: 8px; font-weight: 650; letter-spacing: .14em; }
    h2 { margin: 5px 0 0; color: #14253b; font: 600 18px 'IBM Plex Sans', sans-serif; }
    .close-button { width: 31px; height: 31px; border: 1px solid #e2dfd8; border-radius: 3px; background: transparent; color: #58616a; cursor: pointer; font-size: 21px; line-height: 1; }
    form { padding: 18px 21px 0; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 13px 15px; }
    .full { grid-column: 1 / -1; }
    .field { min-width: 0; display: grid; align-content: start; gap: 6px; color: #44505c; font-size: 10px; font-weight: 550; }
    .field > span, .map-label > span { display: flex; align-items: baseline; gap: 6px; }
    .field b, .map-label b { color: #a5433a; font-size: 9px; }
    .field em { color: #8a8d8c; font-size: 9px; font-style: normal; font-weight: 400; }
    input, select, textarea { width: 100%; min-height: 36px; padding: 8px 10px; border: 1px solid #dfddd7; border-radius: 3px; outline: none; background: #fff; color: #27394b; font: 400 11px Inter, sans-serif; }
    textarea { min-height: 66px; resize: vertical; line-height: 1.5; }
    input:focus, select:focus, textarea:focus { border-color: #687f95; box-shadow: 0 0 0 2px rgba(20,37,59,.08); }
    .field small { color: #a43e36; font-size: 9px; font-weight: 400; }
    .map-field { display: grid; gap: 8px; }
    .map-label { display: grid; gap: 4px; color: #44505c; font-size: 10px; font-weight: 550; }
    .map-label small { color: #7b8083; font-size: 9px; font-weight: 400; line-height: 1.45; }
    .location-map { width: 100%; height: 220px; border: 1px solid #dcd9d2; border-radius: 3px; background: #e8e7e2; }
    .visibility-field { display: flex; align-items: center; gap: 8px; color: #5b5f66; font-size: 10px; }
    .visibility-field input { width: 14px; min-height: 14px; accent-color: #14253b; }
    .error-message { margin-top: 14px; padding: 9px 10px; border: 1px solid #ead3d0; border-radius: 3px; background: #fbefed; color: #8d3932; font-size: 10px; line-height: 1.5; }
    .dialog-footer { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 8px; margin: 17px -21px 0; padding: 12px 21px; border-top: 1px solid #ece9e2; background: #faf9f6; }
    .dialog-footer button { min-height: 35px; padding: 0 13px; border-radius: 3px; cursor: pointer; font: 550 10px Inter, sans-serif; }
    .cancel-button { border: 1px solid #dedbd4; background: transparent; color: #4c5965; }
    .save-button { border: 1px solid #14253b; background: #14253b; color: white; }
    .dialog-footer button:disabled, .close-button:disabled { opacity: .6; cursor: wait; }
    @media (max-width: 767px) {
      .backdrop { display: block; padding: 0; }
      .dialog { width: 100%; height: 100dvh; max-height: 100dvh; border: 0; border-radius: 0; }
      .dialog-header { padding: 15px 16px; }
      form { padding: 15px 16px 0; }
      .form-grid { grid-template-columns: 1fr 1fr; gap: 12px 10px; }
      .location-map { height: 200px; }
      .dialog-footer { margin-inline: -16px; padding-inline: 16px; }
    }
    @media (max-width: 375px) { .form-grid { grid-template-columns: 1fr; } .field { grid-column: 1 / -1; } .location-map { height: 185px; } }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { scroll-behavior: auto !important; } }
  `],
})
export class NegocioFormModalComponent implements AfterViewInit, OnDestroy {
  @Input() business: (Negocio & NegocioContacto) | null = null;
  @Input() categories: CategoriaNegocio[] = [];
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly saved = new EventEmitter<void>();
  @ViewChild('mapElement', { static: true }) private mapElement!: ElementRef<HTMLDivElement>;

  private readonly fb = inject(FormBuilder);
  private readonly directorio = inject(DirectorioService);
  private readonly subscriptions = new Subscription();
  private map?: L.Map;
  private marker?: L.CircleMarker;
  readonly saving = signal(false);
  readonly errorMessage = signal('');

  readonly form = this.fb.group({
    nombre: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(160)]),
    categoriaId: this.fb.nonNullable.control('', Validators.required),
    descripcion: this.fb.nonNullable.control('', Validators.maxLength(1000)),
    direccion: this.fb.nonNullable.control('', Validators.maxLength(240)),
    telefono: this.fb.nonNullable.control(''),
    whatsapp: this.fb.nonNullable.control(''),
    facebook: this.fb.nonNullable.control(''),
    instagram: this.fb.nonNullable.control(''),
    sitioWeb: this.fb.nonNullable.control(''),
    lat: this.fb.control<number | null>(null, [Validators.required, Validators.min(-90), Validators.max(90)]),
    lng: this.fb.control<number | null>(null, [Validators.required, Validators.min(-180), Validators.max(180)]),
    oculto: this.fb.nonNullable.control(false),
  });

  ngAfterViewInit(): void {
    const lat = this.business?.lat ?? null;
    const lng = this.business?.lng ?? null;
    const initial: L.LatLngExpression = lat !== null && lng !== null ? [lat, lng] : EL_CEBOLLAR;
    this.map = L.map(this.mapElement.nativeElement, { zoomControl: true }).setView(initial, lat !== null ? 16 : 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.form.patchValue({ lat: event.latlng.lat, lng: event.latlng.lng });
      this.setMarker(event.latlng);
      this.errorMessage.set('');
    });

    if (this.business) {
      this.form.patchValue({
        nombre: this.business.nombre,
        categoriaId: this.business.categoria.id,
        descripcion: this.business.descripcion ?? '',
        direccion: this.business.direccion ?? '',
        telefono: this.business.telefono ?? '',
        whatsapp: this.business.whatsapp ?? '',
        facebook: this.business.facebook ?? '',
        instagram: this.business.instagram ?? '',
        sitioWeb: this.business.sitioWeb ?? '',
        lat: this.business.lat,
        lng: this.business.lng,
        oculto: this.business.oculto,
      });
      this.setMarker([this.business.lat, this.business.lng]);
    }
    window.setTimeout(() => this.map?.invalidateSize(), 0);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.map?.remove();
  }

  closeOnBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.saving()) this.closed.emit();
  }

  syncMarkerFromForm(): void {
    const { lat, lng } = this.form.getRawValue();
    if (lat === null || lng === null || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      this.marker?.remove();
      this.marker = undefined;
      return;
    }
    this.setMarker([lat, lng]);
    this.map?.panTo([lat, lng]);
  }

  save(): void {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const values = this.form.getRawValue();
    if (values.lat === null || values.lng === null) return;

    const payload: NegocioWrite & NegocioContacto = {
      nombre: values.nombre.trim(),
      categoriaId: values.categoriaId,
      lat: values.lat,
      lng: values.lng,
    };
    const descripcion = values.descripcion.trim();
    const direccion = values.direccion.trim();
    const telefono = values.telefono.trim();
    const whatsapp = values.whatsapp.trim();
    const facebook = values.facebook.trim();
    const instagram = values.instagram.trim();
    const sitioWeb = values.sitioWeb.trim();
    if (this.business) {
      payload.descripcion = descripcion || null;
      payload.direccion = direccion || null;
      payload.oculto = values.oculto;
      payload.telefono = telefono || null;
      payload.whatsapp = whatsapp || null;
      payload.facebook = facebook || null;
      payload.instagram = instagram || null;
      payload.sitioWeb = sitioWeb || null;
    } else {
      if (descripcion) payload.descripcion = descripcion;
      if (direccion) payload.direccion = direccion;
      if (telefono) payload.telefono = telefono;
      if (whatsapp) payload.whatsapp = whatsapp;
      if (facebook) payload.facebook = facebook;
      if (instagram) payload.instagram = instagram;
      if (sitioWeb) payload.sitioWeb = sitioWeb;
    }

    this.errorMessage.set('');
    this.saving.set(true);
    const request = this.business
      ? this.directorio.updateNegocio(this.business.id, payload)
      : this.directorio.createNegocio(payload);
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

  private setMarker(point: L.LatLngExpression): void {
    if (!this.map) return;
    if (this.marker) this.marker.setLatLng(point);
    else {
      this.marker = L.circleMarker(point, {
        radius: 8,
        color: '#faf9f6',
        weight: 3,
        fillColor: '#14253b',
        fillOpacity: 1,
      }).addTo(this.map);
    }
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar negocios.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudo guardar el negocio. Revisa los datos e inténtalo nuevamente.';
  }
}
