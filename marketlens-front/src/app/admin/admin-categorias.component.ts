import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { CategoriaAdmin, CategoriaWrite, DirectorioService, TipoNegocio } from '../directorio/directorio.service';
import { CategoriaFormModalComponent } from './categoria-form-modal.component';

type TipoFiltro = '' | TipoNegocio;
type EstadoFiltro = 'todos' | 'activa' | 'inactiva';

@Component({
  selector: 'app-admin-categorias',
  standalone: true,
  imports: [CategoriaFormModalComponent],
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / EL CEBOLLAR</span>
        <h1>Categorías</h1>
        <p>Categorías de negocios y servicios disponibles en el catastro.</p>
      </div>
      <button class="primary-button add-button" type="button" (click)="openCreate()">
        <span aria-hidden="true">+</span> Agregar categoría
      </button>
    </section>

    @if (pageError()) { <div class="notice error" role="alert">{{ pageError() }}</div> }
    @if (successMessage()) { <div class="notice success" role="status">{{ successMessage() }}</div> }

    <section class="listing-card" aria-label="Listado de categorías">
      <div class="listing-top">
        <div><h2>Catálogo de categorías</h2><p>Mostrando {{ filteredCategories().length }} categorías</p></div>
      </div>
      <div class="filters">
        <label>
          <span>Tipo</span>
          <select [value]="typeFilter()" (change)="setTypeFilter($event)">
            <option value="">Todos</option>
            <option value="COMERCIO">Comercio</option>
            <option value="SERVICIO">Servicio</option>
          </select>
        </label>
        <label>
          <span>Estado</span>
          <select [value]="stateFilter()" (change)="setStateFilter($event)">
            <option value="todos">Todos</option>
            <option value="activa">Activa</option>
            <option value="inactiva">Inactiva</option>
          </select>
        </label>
      </div>

      @if (loading()) {
        <div class="list-state" role="status"><span class="spinner"></span> Cargando categorías…</div>
      } @else if (categories().length === 0 && pageError()) {
        <div class="list-state" role="status">No fue posible cargar el listado.</div>
      } @else if (filteredCategories().length === 0) {
        <div class="list-state empty">
          <span class="empty-mark" aria-hidden="true">⌕</span>
          <strong>No hay categorías para estos filtros</strong>
          <span>Prueba con otros criterios.</span>
        </div>
      } @else {
        <div class="desktop-table-wrap">
          <table>
            <thead>
              <tr><th>Nombre de la categoría</th><th>Tipo</th><th>Grupo</th><th>Negocios asignados</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              @for (category of filteredCategories(); track category.id) {
                <tr>
                  <td><strong class="category-name">{{ category.nombre }}</strong></td>
                  <td><span class="type-badge" [class.commerce]="category.tipo === 'COMERCIO'" [class.service]="category.tipo === 'SERVICIO'"><span aria-hidden="true">{{ category.tipo === 'COMERCIO' ? '▦' : '⚒' }}</span>{{ typeLabel(category.tipo) }}</span></td>
                  <td [class.no-group]="!category.grupo">{{ category.grupo || '— Sin grupo' }}</td>
                  <td><span class="assigned-count" [class.has-businesses]="category.negociosAsignados > 0">{{ category.negociosAsignados }} {{ category.negociosAsignados === 1 ? 'negocio' : 'negocios' }}</span></td>
                  <td><button class="visibility-toggle" type="button" role="switch" [attr.aria-checked]="category.activo" [attr.aria-label]="category.activo ? 'Desactivar ' + category.nombre : 'Activar ' + category.nombre" [disabled]="isTogglePending(category.id)" (click)="toggleActive(category)"><span></span><b>{{ category.activo ? 'Activa' : 'Inactiva' }}</b></button></td>
                  <td><div class="row-actions"><button type="button" [attr.aria-label]="'Editar ' + category.nombre" title="Editar" (click)="openEdit(category)">✎</button><button type="button" class="delete-action" [attr.aria-label]="'Eliminar ' + category.nombre" title="Eliminar" (click)="requestDelete(category)">⌫</button></div></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="business-cards">
          @for (category of filteredCategories(); track category.id) {
            <article class="business-card">
              <div class="card-title-row">
                <div class="card-title">
                  <strong>{{ category.nombre }}</strong>
                  <div class="card-badges">
                    <span class="type-badge" [class.commerce]="category.tipo === 'COMERCIO'" [class.service]="category.tipo === 'SERVICIO'"><span aria-hidden="true">{{ category.tipo === 'COMERCIO' ? '▦' : '⚒' }}</span>{{ typeLabel(category.tipo) }}</span>
                    <span class="group-label" [class.no-group]="!category.grupo">{{ category.grupo || 'Sin grupo' }}</span>
                  </div>
                </div>
                <span class="assigned-count" [class.has-businesses]="category.negociosAsignados > 0">{{ category.negociosAsignados }} {{ category.negociosAsignados === 1 ? 'negocio' : 'negocios' }}</span>
              </div>
              <div class="card-meta">
                <button class="visibility-toggle" type="button" role="switch" [attr.aria-checked]="category.activo" [attr.aria-label]="category.activo ? 'Desactivar ' + category.nombre : 'Activar ' + category.nombre" [disabled]="isTogglePending(category.id)" (click)="toggleActive(category)"><span></span><b>{{ category.activo ? 'Activa' : 'Inactiva' }}</b></button>
                <div class="row-actions"><button type="button" [attr.aria-label]="'Editar ' + category.nombre" title="Editar" (click)="openEdit(category)">✎</button><button type="button" class="delete-action" [attr.aria-label]="'Eliminar ' + category.nombre" title="Eliminar" (click)="requestDelete(category)">⌫</button></div>
              </div>
            </article>
          }
        </div>
      }
    </section>

    @if (formOpen()) {
      <app-categoria-form-modal [category]="categoryToEdit()" (closed)="closeForm()" (saved)="onCategorySaved()" />
    }

    @if (deleteTarget(); as target) {
      <div class="dialog-backdrop" (click)="closeDeleteDialog($event)">
        <section class="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" (click)="$event.stopPropagation()">
          <span class="delete-symbol" aria-hidden="true">!</span>
          @if (target.negociosAsignados > 0) {
            <h2 id="delete-title">No se puede eliminar</h2>
            <p><strong>{{ target.nombre }}</strong> tiene {{ target.negociosAsignados }} {{ target.negociosAsignados === 1 ? 'negocio asignado' : 'negocios asignados' }}. No se puede eliminar mientras tenga negocios asociados — puedes ocultarla en su lugar.</p>
          } @else {
            <h2 id="delete-title">Eliminar categoría</h2>
            <p>¿Eliminar <strong>{{ target.nombre }}</strong>? Esta acción no se puede deshacer.</p>
          }
          @if (deleteError()) { <div class="notice error" role="alert">{{ deleteError() }}</div> }
          <div class="dialog-actions">
            <button type="button" class="secondary-button" [disabled]="deleting()" (click)="deleteTarget.set(null)">Cancelar</button>
            @if (target.negociosAsignados > 0) {
              <button type="button" class="primary-button" [disabled]="deleting()" (click)="confirmDelete()">{{ deleting() ? 'Actualizando…' : 'Ocultar categoría' }}</button>
            } @else {
              <button type="button" class="danger-button" [disabled]="deleting()" (click)="confirmDelete()">{{ deleting() ? 'Eliminando…' : 'Eliminar permanentemente' }}</button>
            }
          </div>
        </section>
      </div>
    }
  `,
  styles: [`
    :host { display: block; --navy: #14253b; --slate: #5b5f66; --paper: #faf9f6; }
    * { box-sizing: border-box; }
    button, select { font: inherit; }
    .page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 23px; }
    .eyebrow { color: #78818a; font-size: 9px; font-weight: 650; letter-spacing: .15em; }
    h1 { margin: 8px 0 5px; color: var(--navy); font: 600 28px 'IBM Plex Sans', sans-serif; letter-spacing: -.025em; }
    .page-heading p { margin: 0; color: var(--slate); font-size: 12px; }
    .primary-button { min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 13px; border: 1px solid var(--navy); border-radius: 4px; background: var(--navy); color: #fff; cursor: pointer; font-size: 11px; font-weight: 600; white-space: nowrap; }
    .primary-button:hover:not(:disabled) { background: #203d5c; }
    .primary-button:disabled { opacity: .55; cursor: not-allowed; }
    .add-button span { font-size: 17px; font-weight: 400; line-height: 1; }
    .listing-card { overflow: hidden; border: 1px solid #e8e5de; border-radius: 5px; background: var(--paper); box-shadow: 0 2px 9px rgba(27,35,43,.025); }
    .listing-top { display: flex; justify-content: space-between; align-items: center; padding: 18px 20px 14px; }
    .listing-top h2 { margin: 0 0 4px; color: var(--navy); font: 600 14px 'IBM Plex Sans', sans-serif; }
    .listing-top p { margin: 0; color: #787d81; font-size: 10px; }
    .filters { display: grid; grid-template-columns: repeat(2, minmax(150px, 220px)); gap: 11px; padding: 13px 20px 16px; border-top: 1px solid #eeece7; border-bottom: 1px solid #eeece7; background: #fdfcf9; }
    .filters label { display: grid; grid-template-columns: auto minmax(90px, 1fr); align-items: center; gap: 8px; color: #73777b; font-size: 9px; }
    .filters select { width: 100%; height: 34px; padding: 0 9px; border: 1px solid #dfddd7; border-radius: 3px; outline: none; background: #fff; color: #28384a; font-size: 10px; }
    .filters select:focus { border-color: #687f95; box-shadow: 0 0 0 2px rgba(20,37,59,.08); }
    .desktop-table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { height: 39px; padding: 0 14px; border-bottom: 1px solid #ece9e2; color: #777b7e; font-size: 9px; font-weight: 600; white-space: nowrap; }
    td { height: 59px; padding: 9px 14px; border-bottom: 1px solid #efede8; color: #46505a; font-size: 10px; }
    tr:last-child td { border-bottom: 0; }
    .category-name { color: #1d2b3a; font-size: 10px; font-weight: 600; }
    .type-badge { display: inline-flex; align-items: center; gap: 5px; padding: 4px 7px; border: 1px solid; border-radius: 3px; font-size: 9px; white-space: nowrap; }
    .type-badge.commerce { border-color: #e6e1d7; background: #f1eee7; color: #485563; }
    .type-badge.service { border-color: #dce0e7; background: #e9ebf0; color: #45546a; }
    .no-group { color: #a0a09b; font-style: italic; }
    .assigned-count { display: inline-block; padding: 4px 6px; border-radius: 3px; color: #898b88; font-size: 9px; white-space: nowrap; }
    .assigned-count.has-businesses { background: #f0f3f7; color: #14253b; border: 1px solid #dce3ea; font-weight: 650; }
    .visibility-toggle { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; background: none; color: #5d686f; cursor: pointer; font-size: 9px; white-space: nowrap; }
    .visibility-toggle > span { position: relative; width: 25px; height: 14px; border-radius: 8px; background: #c9c7c1; transition: background .15s; }
    .visibility-toggle > span::after { position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: #fff; content: ''; transition: transform .15s; }
    .visibility-toggle[aria-checked="true"] > span { background: #14253b; }
    .visibility-toggle[aria-checked="true"] > span::after { transform: translateX(11px); }
    .visibility-toggle:disabled { opacity: .55; cursor: wait; }
    .row-actions { display: flex; justify-content: flex-end; gap: 5px; }
    .row-actions button { width: 29px; height: 29px; border: 1px solid transparent; border-radius: 3px; background: transparent; color: #67717a; cursor: pointer; font-size: 15px; }
    .row-actions button:hover { border-color: #e7e1d3; background: #f6f3ed; color: var(--navy); }
    .row-actions .delete-action { color: #9a5c55; }
    .list-state { min-height: 175px; display: flex; align-items: center; justify-content: center; gap: 9px; color: #68717a; font-size: 11px; }
    .empty { flex-direction: column; gap: 7px; padding: 20px; text-align: center; }
    .empty strong { color: #344456; font-size: 12px; font-weight: 600; }
    .empty > span:last-child { color: #838680; font-size: 10px; line-height: 1.55; }
    .empty-mark { color: #8a969d; font-size: 23px; }
    .spinner { width: 13px; height: 13px; border: 1.5px solid #c8c8c3; border-top-color: var(--navy); border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .business-cards { display: none; }
    .business-card { padding: 12px; border: 1px solid #eeece7; border-radius: 4px; background: #fff; }
    .card-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; }
    .card-title { flex: 1; min-width: 0; display: grid; gap: 7px; }
    .card-title > strong { color: #203147; font-size: 11px; }
    .card-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
    .group-label { color: #6b7177; font-size: 9px; }
    .card-meta { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 8px; border-top: 1px solid #f0eee9; }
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
    .secondary-button, .danger-button { min-height: 34px; padding: 0 12px; border-radius: 3px; cursor: pointer; font-size: 10px; }
    .secondary-button { border: 1px solid #dedbd4; background: transparent; color: #435161; }
    .danger-button { border: 1px solid #9a3d36; background: #9a3d36; color: white; }
    .secondary-button:disabled, .danger-button:disabled { opacity: .6; cursor: wait; }
    @media (max-width: 1023px) {
      .desktop-table-wrap { display: none; }
      .business-cards { display: grid; gap: 9px; padding: 12px; }
    }
    @media (max-width: 767px) {
      .page-heading { align-items: flex-start; flex-direction: column; gap: 13px; margin-bottom: 18px; }
      h1 { font-size: 25px; }
      .add-button { width: 100%; }
      .listing-top { padding: 15px 13px 12px; }
      .filters { grid-template-columns: 1fr; gap: 9px; padding: 12px 13px; }
      .filters label { grid-template-columns: 52px 1fr; }
      .delete-dialog { padding: 20px; }
      .dialog-actions { flex-direction: column-reverse; }
      .dialog-actions button { min-height: 39px; }
    }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
  `],
})
export class AdminCategoriasComponent implements OnInit, OnDestroy {
  private readonly directorio = inject(DirectorioService);
  private readonly subscriptions = new Subscription();

  readonly categories = signal<CategoriaAdmin[]>([]);
  readonly loading = signal(true);
  readonly pageError = signal('');
  readonly successMessage = signal('');
  readonly typeFilter = signal<TipoFiltro>('');
  readonly stateFilter = signal<EstadoFiltro>('todos');
  readonly pendingToggle = signal<Set<string>>(new Set());
  readonly formOpen = signal(false);
  readonly categoryToEdit = signal<CategoriaAdmin | null>(null);
  readonly deleteTarget = signal<CategoriaAdmin | null>(null);
  readonly deleteError = signal('');
  readonly deleting = signal(false);
  readonly filteredCategories = computed(() => this.categories().filter((category) => {
    const matchesType = !this.typeFilter() || category.tipo === this.typeFilter();
    const matchesState = this.stateFilter() === 'todos'
      || (this.stateFilter() === 'activa' ? category.activo : !category.activo);
    return matchesType && matchesState;
  }));

  ngOnInit(): void {
    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadCategories(): void {
    this.loading.set(true);
    this.pageError.set('');
    this.subscriptions.add(this.directorio.getCategoriasAdmin().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.categories.set([]);
        this.loading.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudieron cargar las categorías.'));
      },
    }));
  }

  setTypeFilter(event: Event): void {
    this.typeFilter.set((event.target as HTMLSelectElement).value as TipoFiltro);
  }

  setStateFilter(event: Event): void {
    this.stateFilter.set((event.target as HTMLSelectElement).value as EstadoFiltro);
  }

  typeLabel(type: TipoNegocio): string {
    return type === 'COMERCIO' ? 'Comercio' : 'Servicio';
  }

  isTogglePending(id: string): boolean {
    return this.pendingToggle().has(id);
  }

  toggleActive(category: CategoriaAdmin): void {
    if (this.isTogglePending(category.id)) return;
    this.setTogglePending(category.id, true);
    this.pageError.set('');
    this.successMessage.set('');
    const payload: Partial<CategoriaWrite> = { activo: !category.activo };
    this.subscriptions.add(this.directorio.updateCategoria(category.id, payload).subscribe({
      next: () => {
        this.setTogglePending(category.id, false);
        this.successMessage.set(`Estado actualizado para “${category.nombre}”.`);
        this.loadCategories();
      },
      error: (error: HttpErrorResponse) => {
        this.setTogglePending(category.id, false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo actualizar el estado de la categoría.'));
      },
    }));
  }

  openCreate(): void {
    this.categoryToEdit.set(null);
    this.formOpen.set(true);
  }

  openEdit(category: CategoriaAdmin): void {
    this.categoryToEdit.set(category);
    this.formOpen.set(true);
  }

  closeForm(): void {
    this.formOpen.set(false);
    this.categoryToEdit.set(null);
  }

  onCategorySaved(): void {
    this.closeForm();
    this.successMessage.set('Los cambios de la categoría se guardaron correctamente.');
    this.loadCategories();
  }

  requestDelete(category: CategoriaAdmin): void {
    this.deleteError.set('');
    this.deleteTarget.set(category);
  }

  closeDeleteDialog(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.deleting()) this.deleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    const onSuccess = (): void => {
      this.deleting.set(false);
      this.deleteTarget.set(null);
      this.successMessage.set(target.negociosAsignados > 0
        ? `“${target.nombre}” se ocultó correctamente.`
        : `“${target.nombre}” se eliminó permanentemente.`);
      this.loadCategories();
    };
    const onError = (error: HttpErrorResponse): void => {
      this.deleting.set(false);
      this.deleteError.set(this.getErrorMessage(error, 'No se pudo completar la acción para esta categoría.'));
    };
    if (target.negociosAsignados > 0) {
      this.subscriptions.add(this.directorio.updateCategoria(target.id, { activo: false }).subscribe({
        next: onSuccess,
        error: onError,
      }));
    } else {
      this.subscriptions.add(this.directorio.deleteCategoria(target.id).subscribe({
        next: onSuccess,
        error: onError,
      }));
    }
  }

  private setTogglePending(id: string, pending: boolean): void {
    const ids = new Set(this.pendingToggle());
    if (pending) ids.add(id);
    else ids.delete(id);
    this.pendingToggle.set(ids);
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar categorías.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return fallback;
  }
}
