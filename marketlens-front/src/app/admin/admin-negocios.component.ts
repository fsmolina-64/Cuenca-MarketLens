import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  CategoriaNegocio,
  DirectorioService,
  FuenteNegocio,
  Negocio,
  NegociosPage,
} from '../directorio/directorio.service';
import { NegocioFormModalComponent } from './negocio-form-modal.component';

type EstadoFiltro = 'todos' | 'visible' | 'oculto';

@Component({
  selector: 'app-admin-negocios',
  standalone: true,
  imports: [NegocioFormModalComponent],
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / EL CEBOLLAR</span>
        <h1>Negocios</h1>
        <p>Catastro de negocios registrados en El Cebollar.</p>
      </div>
      <button class="primary-button add-button" type="button" (click)="openCreate()" [disabled]="!categoriesLoaded() || categories().length === 0">
        <span aria-hidden="true">+</span> Agregar negocio
      </button>
    </section>

    @if (categoryError()) { <div class="notice error" role="alert">{{ categoryError() }}</div> }
    @if (pageError()) { <div class="notice error" role="alert">{{ pageError() }}</div> }
    @if (successMessage()) { <div class="notice success" role="status">{{ successMessage() }}</div> }

    <section class="listing-card" aria-label="Listado de negocios">
      <div class="listing-top">
        <div><h2>Negocios registrados</h2><p>Mostrando {{ businesses().length }} de {{ total() }}</p></div>
        <button class="refresh-button" type="button" (click)="loadBusinesses()" [disabled]="loading()">Actualizar</button>
      </div>
      <div class="filters">
        <label>
          <span>Categoría</span>
          <select [value]="categoryFilter()" (change)="setCategory($event)">
            <option value="">Todas las categorías</option>
            @for (category of categories(); track category.id) { <option [value]="category.id">{{ category.nombre }}</option> }
          </select>
        </label>
        <label>
          <span>Fuente</span>
          <select [value]="sourceFilter()" (change)="setSource($event)">
            <option value="">Todas las fuentes</option>
            <option value="LEVANTAMIENTO">Levantamiento</option>
            <option value="OSM">OpenStreetMap</option>
          </select>
        </label>
        <label>
          <span>Estado</span>
          <select [value]="stateFilter()" (change)="setState($event)">
            <option value="todos">Todos</option>
            <option value="visible">Visible</option>
            <option value="oculto">Oculto</option>
          </select>
        </label>
      </div>

      @if (loading()) {
        <div class="list-state" role="status"><span class="spinner"></span> Cargando negocios…</div>
      } @else if (businesses().length === 0) {
        <div class="list-state empty">
          <span class="empty-mark" aria-hidden="true">⌕</span>
          <strong>No hay negocios para estos filtros</strong>
          <span>Prueba con otros criterios o agrega un negocio registrado en El Cebollar.</span>
        </div>
      } @else {
        <div class="desktop-table-wrap">
          <table>
            <thead><tr><th>Negocio</th><th>Categoría</th><th>Ubicación</th><th>Fuente</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              @for (business of businesses(); track business.id) {
                <tr>
                  <td><div class="business-cell">@if (business.fotos?.length) { <img class="business-thumb" [src]="business.fotos[0].url" alt=""> } @else { <span class="type-placeholder" aria-hidden="true">{{ business.categoria.tipo === 'COMERCIO' ? 'C' : 'S' }}</span> }<span><strong>{{ business.nombre }}</strong><small>{{ business.categoria.tipo === 'COMERCIO' ? 'Comercio' : 'Servicio' }} · 📷 {{ business.fotos?.length ?? 0 }}/4</small></span></div></td>
                  <td><span class="category-badge">{{ business.categoria.nombre }}</span></td>
                  <td class="location-cell">{{ business.direccion || formatCoordinates(business) }}</td>
                  <td><span class="source-label">{{ sourceLabel(business.fuente) }}</span></td>
                  <td><button class="visibility-toggle" type="button" role="switch" [attr.aria-checked]="!business.oculto" [attr.aria-label]="business.oculto ? 'Hacer visible ' + business.nombre : 'Ocultar ' + business.nombre" [disabled]="isVisibilityPending(business.id)" (click)="toggleVisibility(business)"><span></span><b>{{ business.oculto ? 'Oculto' : 'Visible' }}</b></button></td>
                  <td><div class="row-actions"><button type="button" aria-label="Editar negocio" title="Editar" (click)="openEdit(business)">✎</button><button type="button" class="delete-action" aria-label="Eliminar negocio" title="Eliminar" (click)="requestDelete(business)">⌫</button></div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="business-cards">
          @for (business of businesses(); track business.id) {
            <article class="business-card">
              <div class="card-title-row">
                <span class="type-placeholder" aria-hidden="true">{{ business.categoria.tipo === 'COMERCIO' ? 'C' : 'S' }}</span>
                <div class="card-title"><strong>{{ business.nombre }}</strong><span class="category-badge">{{ business.categoria.nombre }}</span></div>
                <button class="more-action" type="button" aria-label="Editar negocio" (click)="openEdit(business)">✎</button>
              </div>
              <p class="card-location">{{ business.direccion || formatCoordinates(business) }}</p>
              <div class="card-meta"><span>{{ sourceLabel(business.fuente) }}</span><button class="visibility-toggle" type="button" role="switch" [attr.aria-checked]="!business.oculto" [attr.aria-label]="business.oculto ? 'Hacer visible ' + business.nombre : 'Ocultar ' + business.nombre" [disabled]="isVisibilityPending(business.id)" (click)="toggleVisibility(business)"><span></span><b>{{ business.oculto ? 'Oculto' : 'Visible' }}</b></button></div>
              <button class="delete-card" type="button" (click)="requestDelete(business)">Eliminar negocio</button>
            </article>
          }
        </div>
      }

      <footer class="pagination">
        <span>{{ paginationDescription() }}</span>
        <div>
          <button type="button" aria-label="Página anterior" [disabled]="page() <= 1 || loading()" (click)="goToPage(page() - 1)">‹</button>
          <span>Página {{ page() }} de {{ pageCount() }}</span>
          <button type="button" aria-label="Página siguiente" [disabled]="page() >= pageCount() || loading()" (click)="goToPage(page() + 1)">›</button>
        </div>
      </footer>
    </section>

    @if (formOpen()) {
      <app-negocio-form-modal [business]="businessToEdit()" [categories]="categories()" (closed)="closeForm()" (saved)="onBusinessSaved()" />
    }

    @if (deleteTarget(); as target) {
      <div class="dialog-backdrop" (click)="closeDeleteDialog($event)">
        <section class="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" (click)="$event.stopPropagation()">
          <span class="delete-symbol" aria-hidden="true">!</span>
          <h2 id="delete-title">Eliminar negocio</h2>
          <p>¿Eliminar <strong>{{ target.nombre }}</strong>? Es un borrado real y permanente; el registro no se podrá recuperar.</p>
          @if (deleteError()) { <div class="notice error" role="alert">{{ deleteError() }}</div> }
          <div class="dialog-actions">
            <button type="button" class="secondary-button" [disabled]="deleting()" (click)="deleteTarget.set(null)">Cancelar</button>
            <button type="button" class="danger-button" [disabled]="deleting()" (click)="confirmDelete()">{{ deleting() ? 'Eliminando…' : 'Eliminar permanentemente' }}</button>
          </div>
        </section>
      </div>
    }
  `,
  styles: [`
    :host { display: block; --navy: #14253b; --ink: #1c1c1c; --slate: #5b5f66; --beige: #e7e1d3; --paper: #faf9f6; }
    * { box-sizing: border-box; }
    .page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 23px; }
    .eyebrow { color: #78818a; font-size: 9px; font-weight: 650; letter-spacing: .15em; }
    h1 { margin: 8px 0 5px; color: var(--navy); font: 600 28px 'IBM Plex Sans', sans-serif; letter-spacing: -.025em; }
    .page-heading p { margin: 0; color: var(--slate); font-size: 12px; }
    button, select { font: inherit; }
    .primary-button { min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 13px; border: 1px solid var(--navy); border-radius: 4px; background: var(--navy); color: #fff; cursor: pointer; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .primary-button:hover:not(:disabled) { background: #203d5c; }
    .primary-button:disabled { opacity: .55; cursor: not-allowed; }
    .add-button span { font-size: 17px; font-weight: 400; line-height: 1; }
    .listing-card { overflow: hidden; border: 1px solid #e8e5de; border-radius: 5px; background: var(--paper); box-shadow: 0 2px 9px rgba(27,35,43,.025); }
    .listing-top { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 14px; }
    .listing-top h2 { margin: 0 0 4px; color: var(--navy); font: 600 14px 'IBM Plex Sans', sans-serif; }
    .listing-top p { margin: 0; color: #787d81; font-size: 10px; }
    .refresh-button, .secondary-button { min-height: 32px; padding: 0 11px; border: 1px solid #dedbd4; border-radius: 3px; background: transparent; color: #435161; cursor: pointer; font-size: 10px; }
    .refresh-button:disabled { opacity: .6; cursor: wait; }
    .filters { display: grid; grid-template-columns: minmax(180px,1.3fr) minmax(150px,1fr) minmax(140px,.8fr); gap: 11px; padding: 13px 20px 16px; border-top: 1px solid #eeece7; border-bottom: 1px solid #eeece7; background: #fdfcf9; }
    .filters label { display: grid; gap: 5px; color: #73777b; font-size: 9px; }
    .filters select { width: 100%; height: 34px; padding: 0 9px; border: 1px solid #dfddd7; border-radius: 3px; outline: none; background: #fff; color: #28384a; font-size: 10px; }
    .filters select:focus { border-color: #687f95; box-shadow: 0 0 0 2px rgba(20,37,59,.08); }
    .desktop-table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { height: 39px; padding: 0 14px; border-bottom: 1px solid #ece9e2; color: #777b7e; font-size: 9px; font-weight: 600; white-space: nowrap; }
    td { height: 65px; padding: 9px 14px; border-bottom: 1px solid #efede8; color: #46505a; font-size: 10px; }
    tr:last-child td { border-bottom: 0; }
    .business-cell { display: flex; align-items: center; gap: 10px; min-width: 165px; }
    .business-cell > span:last-child { display: grid; gap: 4px; }
    .business-cell strong { max-width: 215px; overflow: hidden; color: #1d2b3a; font-size: 10px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .business-cell small { color: #8a8b88; font-size: 9px; }
    .type-placeholder { width: 34px; height: 34px; flex: 0 0 34px; display: grid; place-items: center; border: 1px solid #e8e2d6; border-radius: 4px; background: #f1eee7; color: #66717b; font: 600 11px 'IBM Plex Sans', sans-serif; }
    .business-thumb { width: 44px; height: 34px; flex: 0 0 44px; object-fit: cover; border: 1px solid #e8e2d6; border-radius: 4px; }
    .category-badge { display: inline-flex; max-width: 150px; overflow: hidden; padding: 5px 7px; border: 1px solid #e6e1d7; border-radius: 3px; background: #f7f5f0; color: #485563; font-size: 9px; text-overflow: ellipsis; white-space: nowrap; }
    .location-cell { max-width: 205px; color: #6b7177; line-height: 1.45; }
    .source-label { color: #5b5f66; font-size: 9px; white-space: nowrap; }
    .visibility-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; background: none; color: #5d686f; cursor: pointer; font-size: 9px; }
    .visibility-toggle > span { position: relative; width: 25px; height: 14px; border-radius: 8px; background: #c9c7c1; transition: background .15s; }
    .visibility-toggle > span::after { content: ''; position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: #fff; transition: transform .15s; }
    .visibility-toggle[aria-checked="true"] > span { background: #527a68; }
    .visibility-toggle[aria-checked="true"] > span::after { transform: translateX(11px); }
    .visibility-toggle:disabled { opacity: .55; cursor: wait; }
    .row-actions { display: flex; justify-content: flex-end; gap: 5px; }
    .row-actions button, .more-action { width: 29px; height: 29px; border: 1px solid transparent; border-radius: 3px; background: transparent; color: #67717a; cursor: pointer; font-size: 15px; }
    .row-actions button:hover, .more-action:hover { border-color: #e7e1d3; background: #f6f3ed; color: var(--navy); }
    .row-actions .delete-action { color: #9a5c55; }
    .list-state { min-height: 175px; display: flex; align-items: center; justify-content: center; gap: 9px; color: #68717a; font-size: 11px; }
    .empty { flex-direction: column; gap: 7px; padding: 20px; text-align: center; }
    .empty strong { color: #344456; font-size: 12px; font-weight: 600; }
    .empty > span:last-child { max-width: 380px; color: #838680; font-size: 10px; line-height: 1.55; }
    .empty-mark { color: #8a969d; font-size: 23px; }
    .spinner { width: 13px; height: 13px; border: 1.5px solid #c8c8c3; border-top-color: var(--navy); border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .pagination { min-height: 51px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 18px; border-top: 1px solid #eeece7; color: #777d82; font-size: 9px; }
    .pagination > div { display: flex; align-items: center; gap: 9px; }
    .pagination button { width: 25px; height: 25px; border: 1px solid #e1ded7; border-radius: 3px; background: #fff; color: #26384b; cursor: pointer; font-size: 17px; line-height: 1; }
    .pagination button:disabled { opacity: .4; cursor: default; }
    .business-cards { display: none; }
    .notice { margin: 0 0 14px; padding: 10px 12px; border-radius: 4px; font-size: 11px; line-height: 1.45; }
    .notice.error { border: 1px solid #ead3d0; background: #fbefed; color: #8d3932; }
    .notice.success { border: 1px solid #d5e4d7; background: #edf5ee; color: #42634b; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
    .dialog-backdrop { position: fixed; z-index: 3000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(15,24,34,.55); }
    .delete-dialog { width: min(100%, 430px); padding: 24px; border: 1px solid #e8e5de; border-radius: 6px; background: var(--paper); box-shadow: 0 18px 55px rgba(0,0,0,.2); }
    .delete-symbol { width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid #e4c9c5; border-radius: 50%; color: #a64339; font-weight: 700; }
    .delete-dialog h2 { margin: 14px 0 7px; color: var(--navy); font: 600 17px 'IBM Plex Sans', sans-serif; }
    .delete-dialog p { margin: 0; color: #5b5f66; font-size: 11px; line-height: 1.65; }
    .delete-dialog p strong { color: #29394a; }
    .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 22px; }
    .danger-button { min-height: 34px; padding: 0 12px; border: 1px solid #9a3d36; border-radius: 3px; background: #9a3d36; color: white; cursor: pointer; font-size: 10px; }
    .danger-button:disabled, .secondary-button:disabled { opacity: .6; cursor: wait; }
    @media (max-width: 1023px) {
      .desktop-table-wrap { display: none; }
      .business-cards { display: grid; gap: 9px; padding: 12px; }
      .business-card { padding: 12px; border: 1px solid #eeece7; border-radius: 4px; background: #fff; }
      .card-title-row { display: flex; align-items: center; gap: 9px; }
      .card-title { flex: 1; min-width: 0; display: grid; gap: 5px; }
      .card-title strong { overflow: hidden; color: #203147; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
      .card-title .category-badge { width: fit-content; }
      .more-action { flex: 0 0 auto; }
      .card-location { margin: 10px 0; color: #72787c; font-size: 10px; line-height: 1.5; }
      .card-meta { display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid #f0eee9; }
      .card-meta > span { color: #6b7177; font-size: 9px; }
      .delete-card { margin-top: 8px; padding: 4px 0 0; border: 0; background: none; color: #9a5c55; cursor: pointer; font-size: 9px; }
    }
    @media (max-width: 767px) {
      .page-heading { align-items: flex-start; flex-direction: column; gap: 13px; margin-bottom: 18px; }
      h1 { font-size: 25px; }
      .add-button { width: 100%; }
      .listing-top { padding: 15px 13px 12px; }
      .filters { grid-template-columns: 1fr; gap: 9px; padding: 12px 13px; }
      .filters label { grid-template-columns: 66px 1fr; align-items: center; }
      .filters select { height: 35px; }
      .pagination { padding-inline: 12px; }
      .pagination > div { gap: 5px; }
      .delete-dialog { padding: 20px; }
      .dialog-actions { flex-direction: column-reverse; }
      .dialog-actions button { min-height: 39px; }
    }
    @media (max-width: 375px) { .listing-top { gap: 8px; } .refresh-button { padding-inline: 8px; } }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
  `],
})
export class AdminNegociosComponent implements OnInit, OnDestroy {
  private readonly directorio = inject(DirectorioService);
  private listSubscription?: Subscription;
  private readonly subscriptions = new Subscription();
  private readonly pageSize = 12;

  readonly categories = signal<CategoriaNegocio[]>([]);
  readonly categoriesLoaded = signal(false);
  readonly categoryError = signal('');
  readonly businesses = signal<Negocio[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly pageError = signal('');
  readonly successMessage = signal('');
  readonly categoryFilter = signal('');
  readonly sourceFilter = signal<FuenteNegocio | ''>('');
  readonly stateFilter = signal<EstadoFiltro>('todos');
  readonly pendingVisibility = signal<Set<string>>(new Set());
  readonly formOpen = signal(false);
  readonly businessToEdit = signal<Negocio | null>(null);
  readonly deleteTarget = signal<Negocio | null>(null);
  readonly deleteError = signal('');
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.subscriptions.add(this.directorio.getCategorias().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.categoriesLoaded.set(true);
        this.categoryError.set('');
      },
      error: (error: HttpErrorResponse) => {
        this.categoriesLoaded.set(true);
        this.categoryError.set(this.getErrorMessage(error, 'No se pudieron cargar las categorías desde el servidor.'));
      },
    }));
    this.loadBusinesses();
  }

  ngOnDestroy(): void {
    this.listSubscription?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  loadBusinesses(): void {
    this.listSubscription?.unsubscribe();
    this.loading.set(true);
    this.pageError.set('');
    const state = this.stateFilter();
    this.listSubscription = this.directorio.getNegocios({
      page: this.page(),
      limit: this.pageSize,
      categoriaId: this.categoryFilter() || undefined,
      fuente: this.sourceFilter() || undefined,
      oculto: state === 'todos' ? undefined : state === 'oculto',
    }).subscribe({
      next: (result: NegociosPage) => {
        this.businesses.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.businesses.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudieron cargar los negocios.'));
      },
    });
  }

  setCategory(event: Event): void {
    this.categoryFilter.set((event.target as HTMLSelectElement).value);
    this.resetAndLoad();
  }

  setSource(event: Event): void {
    this.sourceFilter.set((event.target as HTMLSelectElement).value as FuenteNegocio | '');
    this.resetAndLoad();
  }

  setState(event: Event): void {
    this.stateFilter.set((event.target as HTMLSelectElement).value as EstadoFiltro);
    this.resetAndLoad();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pageCount()) return;
    this.page.set(page);
    this.loadBusinesses();
  }

  pageCount(): number {
    return Math.max(1, Math.ceil(this.total() / this.pageSize));
  }

  paginationDescription(): string {
    if (this.total() === 0) return 'Sin resultados';
    const first = (this.page() - 1) * this.pageSize + 1;
    const last = Math.min(this.page() * this.pageSize, this.total());
    return `Mostrando ${first}–${last} de ${this.total()}`;
  }

  formatCoordinates(business: Negocio): string {
    return `${business.lat.toFixed(5)}, ${business.lng.toFixed(5)}`;
  }

  sourceLabel(source: FuenteNegocio): string {
    return source === 'LEVANTAMIENTO' ? 'Verificado en campo' : 'OpenStreetMap';
  }

  isVisibilityPending(id: string): boolean {
    return this.pendingVisibility().has(id);
  }

  toggleVisibility(business: Negocio): void {
    if (this.isVisibilityPending(business.id)) return;
    const pending = new Set(this.pendingVisibility());
    pending.add(business.id);
    this.pendingVisibility.set(pending);
    this.pageError.set('');
    this.subscriptions.add(this.directorio.updateNegocio(business.id, { oculto: !business.oculto }).subscribe({
      next: () => {
        this.removePendingVisibility(business.id);
        this.successMessage.set(`Estado actualizado para “${business.nombre}”.`);
        this.loadBusinesses();
      },
      error: (error: HttpErrorResponse) => {
        this.removePendingVisibility(business.id);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo actualizar la visibilidad del negocio.'));
      },
    }));
  }

  openCreate(): void {
    if (!this.categoriesLoaded() || !this.categories().length) return;
    this.businessToEdit.set(null);
    this.formOpen.set(true);
  }

  openEdit(business: Negocio): void {
    this.businessToEdit.set(business);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.businessToEdit.set(null);
  }

  onBusinessSaved(): void {
    this.closeForm();
    this.successMessage.set('Los cambios del negocio se guardaron correctamente.');
    this.loadBusinesses();
  }

  requestDelete(business: Negocio): void {
    this.deleteError.set('');
    this.deleteTarget.set(business);
  }

  closeDeleteDialog(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.deleting()) this.deleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    this.subscriptions.add(this.directorio.deleteNegocio(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set(`“${target.nombre}” se eliminó permanentemente.`);
        if (this.businesses().length === 1 && this.page() > 1) this.page.update((current) => current - 1);
        this.loadBusinesses();
      },
      error: (error: HttpErrorResponse) => {
        this.deleting.set(false);
        this.deleteError.set(this.getErrorMessage(error, 'No se pudo eliminar el negocio.'));
      },
    }));
  }

  private resetAndLoad(): void {
    this.page.set(1);
    this.successMessage.set('');
    this.loadBusinesses();
  }

  private removePendingVisibility(id: string): void {
    const pending = new Set(this.pendingVisibility());
    pending.delete(id);
    this.pendingVisibility.set(pending);
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar negocios.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return fallback;
  }
}
