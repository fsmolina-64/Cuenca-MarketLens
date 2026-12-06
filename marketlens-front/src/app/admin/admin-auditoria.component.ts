import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { AuditoriaPage, AuditoriaService, RegistroAuditoria, AccionAuditoria } from './auditoria.service';
import { UsuarioAdmin, UsuariosService } from './usuarios.service';

const PAGE_SIZE = 20;
const ACTIONS: AccionAuditoria[] = ['crear', 'actualizar', 'eliminar', 'desactivar'];
const ENTITIES = ['Usuario', 'Negocio'];

@Component({
  selector: 'app-admin-auditoria',
  standalone: true,
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / REGISTROS</span>
        <h1>Auditoría del Sistema</h1>
        <p>Registro cronológico de acciones administrativas sobre usuarios y negocios.</p>
        @if (!loading()) { <small class="result-count">Mostrando {{ records().length }} de {{ total() }}</small> }
      </div>
    </section>

    @if (errorMessage()) {
      <div class="notice error" role="alert">
        <span>{{ errorMessage() }}</span>
        <button type="button" (click)="loadRecords()">Reintentar</button>
      </div>
    }
    @if (adminsError()) { <div class="notice admin-error" role="status">{{ adminsError() }}</div> }

    <section class="audit-card" aria-label="Registro de auditoría">
      <div class="filters">
        <label class="filter-field entity-id-filter">
          <span>Entidad ID</span>
          <input type="search" [value]="entityId()" placeholder="Buscar ID de entidad…" (input)="onEntityIdInput($event)" />
        </label>
        <label class="filter-field date-filter">
          <span>Desde</span>
          <input type="date" [value]="dateFrom()" (change)="onDateFromChange($event)" />
        </label>
        <label class="filter-field date-filter">
          <span>Hasta</span>
          <input type="date" [value]="dateTo()" (change)="onDateToChange($event)" />
        </label>
        <label class="filter-field">
          <span>Administrador</span>
          <select [value]="adminId()" [disabled]="loadingAdmins()" (change)="onAdminChange($event)">
            <option value="">{{ loadingAdmins() ? 'Cargando administradores…' : 'Todos los administradores' }}</option>
            @for (admin of admins(); track admin.id) { <option [value]="admin.id">{{ admin.username }}</option> }
          </select>
        </label>
        <label class="filter-field">
          <span>Acción</span>
          <select [value]="action()" (change)="onActionChange($event)">
            <option value="">Todas</option>
            @for (item of actions; track item) { <option [value]="item">{{ actionLabel(item) }}</option> }
          </select>
        </label>
        <label class="filter-field">
          <span>Entidad</span>
          <select [value]="entity()" (change)="onEntityChange($event)">
            <option value="">Todas</option>
            @for (item of entities; track item) { <option [value]="item">{{ item }}</option> }
          </select>
        </label>
        <button class="clear-filters" type="button" (click)="clearFilters()" [disabled]="!hasFilters()">Limpiar filtros</button>
      </div>
      @if (dateRangeError()) { <div class="filter-error" role="alert">{{ dateRangeError() }}</div> }

      @if (loading()) {
        <div class="list-state" role="status"><span class="spinner"></span>Cargando registros…</div>
      } @else if (records().length === 0) {
        <div class="list-state empty">
          <span aria-hidden="true">⌕</span>
          <strong>No hay registros para estos filtros</strong>
          <small>Prueba con otros criterios de búsqueda.</small>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Fecha / Hora</th><th>Administrador</th><th>Acción</th><th>Entidad afectada</th><th>Detalle</th></tr>
            </thead>
            <tbody>
              @for (record of records(); track record.id) {
                <tr>
                  <td class="date-cell">
                    <time [attr.datetime]="record.fecha" [attr.title]="formatDate(record.fecha)">{{ formatDate(record.fecha) }}</time>
                    <small>{{ relativeDate(record.fecha) }}</small>
                  </td>
                  <td>
                    <div class="admin-cell">
                      <span class="avatar" aria-hidden="true">{{ initials(adminName(record.adminId)) }}</span>
                      <span class="admin-copy"><strong [attr.title]="adminById().has(record.adminId) ? record.adminId : null">{{ adminName(record.adminId) }}</strong></span>
                    </div>
                  </td>
                  <td><span class="action-badge" [class.action-create]="actionClass(record.accion) === 'create'" [class.action-update]="actionClass(record.accion) === 'update'" [class.action-delete]="actionClass(record.accion) === 'delete'">{{ actionLabel(record.accion) }}</span></td>
                  <td class="entity-cell"><strong>{{ record.entidad }}</strong><code [attr.title]="record.entidadId">{{ shortenId(record.entidadId) }}</code></td>
                  <td>
                    <details class="record-details">
                      <summary>Ver detalle</summary>
                      @if (modifiedFields(record.detalle); as fields) {
                        @if (fields.length > 0) {
                          <div class="modified-fields"><strong>Campos modificados:</strong><span>{{ fields.join(', ') }}</span></div>
                        }
                      }
                      <pre>{{ formatDetail(record.detalle) }}</pre>
                    </details>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="record-cards">
          @for (record of records(); track record.id) {
            <article class="record-card">
              <div class="record-card-top">
                <span class="action-badge" [class.action-create]="actionClass(record.accion) === 'create'" [class.action-update]="actionClass(record.accion) === 'update'" [class.action-delete]="actionClass(record.accion) === 'delete'">{{ actionLabel(record.accion) }}</span>
                <time [attr.datetime]="record.fecha" [attr.title]="formatDate(record.fecha)">{{ relativeDate(record.fecha) }}</time>
              </div>
              <div class="record-admin">
                <span class="avatar" aria-hidden="true">{{ initials(adminName(record.adminId)) }}</span>
                <span class="admin-copy"><strong [attr.title]="adminById().has(record.adminId) ? record.adminId : null">{{ adminName(record.adminId) }}</strong></span>
              </div>
              <div class="record-entity"><strong>{{ record.entidad }}</strong><code [attr.title]="record.entidadId">{{ shortenId(record.entidadId) }}</code></div>
              <details class="record-details">
                <summary>Ver detalle</summary>
                @if (modifiedFields(record.detalle); as fields) {
                  @if (fields.length > 0) {
                    <div class="modified-fields"><strong>Campos modificados:</strong><span>{{ fields.join(', ') }}</span></div>
                  }
                }
                <pre>{{ formatDetail(record.detalle) }}</pre>
              </details>
              <time class="exact-date">{{ formatDate(record.fecha) }}</time>
            </article>
          }
        </div>
      }

      <footer class="pagination">
        <span>{{ paginationLabel() }}</span>
        <div class="page-controls">
          <button type="button" [disabled]="page() <= 1 || loading()" (click)="goToPage(page() - 1)">Anterior</button>
          <span>Página {{ page() }} de {{ pageCount() }}</span>
          <button type="button" [disabled]="page() >= pageCount() || loading()" (click)="goToPage(page() + 1)">Siguiente</button>
        </div>
      </footer>
    </section>
  `,
  styles: [`
    :host { display:block; --navy:#14253b; --slate:#5b5f66; --paper:#faf9f6; }
    * { box-sizing:border-box; }
    .page-heading { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:18px; }
    .eyebrow { color:#78818a; font-size:9px; font-weight:650; letter-spacing:.15em; }
    h1 { margin:8px 0 5px; color:var(--navy); font:600 28px 'IBM Plex Sans',sans-serif; letter-spacing:-.025em; }
    .page-heading p { margin:0; color:var(--slate); font-size:12px; }
    .result-count { display:block; margin-top:7px; color:#757b80; font-size:10px; }
    .audit-card { overflow:hidden; border:1px solid #e8e5de; border-radius:5px; background:var(--paper); box-shadow:0 2px 9px rgba(27,35,43,.025); }
    .filters { display:grid; grid-template-columns:minmax(160px,1.3fr) repeat(2,minmax(125px,.75fr)) minmax(155px,1fr) repeat(2,minmax(120px,.8fr)) auto; align-items:end; gap:9px; padding:13px; border-bottom:1px solid #eeece7; background:#f7f6f2; }
    .filter-field { min-width:0; display:grid; gap:5px; color:#6f767b; font-size:9px; }
    .filter-field input,.filter-field select { width:100%; min-width:0; height:35px; padding:0 8px; border:1px solid #e1ded7; border-radius:3px; outline:0; background:#fff; color:#344456; font:400 9px Inter,sans-serif; }
    .filter-field input:focus,.filter-field select:focus { border-color:#687f95; box-shadow:0 0 0 2px rgba(20,37,59,.08); }
    .clear-filters { height:35px; padding:0 9px; border:1px solid #dedbd4; border-radius:3px; background:transparent; color:#526173; cursor:pointer; font-size:9px; white-space:nowrap; }
    .clear-filters:disabled { opacity:.45; cursor:default; }
    .filter-error { padding:8px 13px; border-bottom:1px solid #ead3d0; background:#fbefed; color:#8d3932; font-size:10px; }
    .table-wrap { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; text-align:left; }
    th { height:38px; padding:0 11px; border-bottom:1px solid #eeece7; background:#fbfaf7; color:#72777c; font-size:8px; font-weight:650; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; }
    td { padding:9px 11px; border-bottom:1px solid #f0eee9; color:#48535d; font-size:9px; vertical-align:middle; }
    tbody tr:last-child td { border-bottom:0; }
    .date-cell { min-width:135px; white-space:nowrap; }
    .date-cell time { display:block; color:#46535e; font-size:9px; }
    .date-cell small { display:block; margin-top:4px; color:#8a8d8e; font-size:8px; }
    .admin-cell,.record-admin { display:flex; align-items:center; gap:8px; min-width:145px; }
    .avatar { width:28px; height:28px; flex:0 0 28px; display:grid; place-items:center; border-radius:50%; background:#e9e6de; color:#34475c; font:600 9px 'IBM Plex Sans',sans-serif; }
    .admin-copy { min-width:0; display:grid; gap:3px; }
    .admin-copy strong { max-width:130px; overflow:hidden; color:#334457; font-size:9px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    .admin-copy small { color:#83898d; font:8px ui-monospace,Consolas,monospace; }
    .action-badge { display:inline-flex; min-height:20px; align-items:center; padding:0 7px; border:1px solid #dfe3e7; border-radius:3px; background:#edf0f3; color:#425365; font-size:8px; font-weight:600; white-space:nowrap; }
    .action-create { border-color:#d6e5d9; background:#edf5ee; color:#416149; }
    .action-update { border-color:#d5dfeb; background:#edf2f8; color:#3e5b7a; }
    .action-delete { border-color:#ead3d0; background:#fbefed; color:#93443d; }
    .entity-cell { min-width:140px; }
    .entity-cell strong,.record-entity strong { display:block; color:#334457; font-size:9px; font-weight:600; }
    .entity-cell code,.record-entity code { color:#7b8389; font:8px ui-monospace,Consolas,monospace; }
    .record-details { min-width:78px; }
    .record-details summary { color:#4b6177; cursor:pointer; font-size:9px; white-space:nowrap; }
    .record-details pre { position:relative; z-index:2; width:min(440px,65vw); max-height:220px; overflow:auto; margin:7px 0 0; padding:9px; border:1px solid #e6e2d9; border-radius:3px; background:#f5f3ee; color:#344456; font:9px/1.5 ui-monospace,Consolas,monospace; white-space:pre-wrap; overflow-wrap:anywhere; }
    .modified-fields { display:grid; gap:4px; margin-top:8px; color:#48535d; font-size:9px; line-height:1.45; }
    .modified-fields strong { color:#334457; font-weight:600; }
    .record-cards { display:none; }
    .list-state { min-height:170px; display:flex; align-items:center; justify-content:center; gap:9px; color:#68717a; font-size:11px; }
    .spinner { width:13px; height:13px; border:1.5px solid #c8c8c3; border-top-color:var(--navy); border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .empty { flex-direction:column; gap:6px; text-align:center; }
    .empty > span { color:#8a969d; font-size:23px; }
    .empty strong { color:#344456; font-size:12px; font-weight:600; }
    .empty small { color:#838680; font-size:10px; }
    .pagination { min-height:50px; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 14px; border-top:1px solid #eeece7; color:#777d82; font-size:9px; }
    .page-controls { display:flex; align-items:center; gap:8px; }
    .page-controls button { min-height:27px; padding:0 9px; border:1px solid #e1ded7; border-radius:3px; background:#fff; color:#344456; cursor:pointer; font-size:9px; }
    .page-controls button:disabled { opacity:.45; cursor:default; }
    .notice { margin:0 0 13px; padding:10px 12px; border-radius:4px; font-size:10px; line-height:1.5; }
    .notice.error { display:flex; align-items:center; justify-content:space-between; gap:12px; border:1px solid #ead3d0; background:#fbefed; color:#8d3932; }
    .notice.admin-error { border:1px solid #e8e1cb; background:#f7f3e7; color:#6f5c2c; }
    .notice button { border:0; background:transparent; color:#77342e; cursor:pointer; font-size:10px; font-weight:650; text-decoration:underline; }
    @media(max-width:1199px) {
      .filters { grid-template-columns:repeat(3,minmax(0,1fr)); }
      .entity-id-filter { grid-column:span 2; }
      .clear-filters { justify-self:start; }
    }
    @media(max-width:767px) {
      .page-heading { margin-bottom:15px; }
      h1 { font-size:25px; }
      .page-heading p { font-size:11px; line-height:1.5; }
      .filters { grid-template-columns:1fr 1fr; gap:8px; padding:10px; }
      .entity-id-filter { grid-column:1 / -1; }
      .clear-filters { height:34px; }
      .table-wrap { display:none; }
      .record-cards { display:grid; gap:8px; padding:10px; }
      .record-card { padding:11px; border:1px solid #eeece7; border-radius:4px; background:#fff; }
      .record-card-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
      .record-card-top time,.exact-date { color:#7a8186; font-size:9px; }
      .record-admin { margin-top:10px; }
      .record-entity { display:flex; align-items:center; gap:8px; margin-top:9px; padding-top:8px; border-top:1px solid #f0eee9; }
      .record-card .record-details { margin-top:10px; }
      .record-card .record-details pre { width:100%; max-height:190px; }
      .exact-date { display:block; margin-top:9px; }
      .pagination { align-items:flex-start; flex-direction:column; padding:11px; }
      .page-controls { width:100%; justify-content:space-between; }
      .notice.error { align-items:flex-start; }
    }
    @media(max-width:375px) {
      .filters { grid-template-columns:1fr; }
      .entity-id-filter { grid-column:auto; }
      .clear-filters { width:100%; }
      .record-details pre { font-size:8px; }
    }
    @media(prefers-reduced-motion:reduce) { *,*::before,*::after { animation-duration:.01ms!important; transition-duration:.01ms!important; } }
  `],
})
export class AdminAuditoriaComponent implements OnInit, OnDestroy {
  private readonly auditoriaService = inject(AuditoriaService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly subscriptions = new Subscription();
  private readonly entityIdChanges = new Subject<string>();
  private recordsRequest?: Subscription;
  private readonly pageSize = PAGE_SIZE;

  readonly actions = ACTIONS;
  readonly entities = ENTITIES;
  readonly records = signal<RegistroAuditoria[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly entityId = signal('');
  readonly dateFrom = signal('');
  readonly dateTo = signal('');
  readonly adminId = signal('');
  readonly action = signal<AccionAuditoria | ''>('');
  readonly entity = signal('');
  readonly admins = signal<UsuarioAdmin[]>([]);
  readonly adminById = signal<Map<string, UsuarioAdmin>>(new Map());
  readonly loadingAdmins = signal(true);
  readonly adminsError = signal('');
  readonly errorMessage = signal('');
  readonly dateRangeError = signal('');

  ngOnInit(): void {
    this.subscriptions.add(this.entityIdChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
    ).subscribe((value) => {
      this.entityId.set(value);
      this.page.set(1);
      this.loadRecords();
    }));
    this.loadAdmins(1, [], null);
    this.loadRecords();
  }

  ngOnDestroy(): void {
    this.recordsRequest?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  loadRecords(): void {
    if (!this.setDateRangeError()) return;
    this.recordsRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.recordsRequest = this.auditoriaService.getRegistros({
      page: this.page(),
      limit: this.pageSize,
      entidadId: this.entityId() || undefined,
      fechaDesde: this.isoDateBoundary(this.dateFrom(), false),
      fechaHasta: this.isoDateBoundary(this.dateTo(), true),
      adminId: this.adminId() || undefined,
      accion: this.action() || undefined,
      entidad: this.entity() || undefined,
    }).subscribe({
      next: (result: AuditoriaPage) => {
        this.records.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.records.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.errorMessage.set(this.getErrorMessage(error, 'No se pudieron cargar los registros de auditoría.'));
      },
    });
  }

  onEntityIdInput(event: Event): void {
    this.entityIdChanges.next((event.target as HTMLInputElement).value);
  }

  onDateFromChange(event: Event): void {
    this.dateFrom.set((event.target as HTMLInputElement).value);
    this.page.set(1);
    this.loadRecords();
  }

  onDateToChange(event: Event): void {
    this.dateTo.set((event.target as HTMLInputElement).value);
    this.page.set(1);
    this.loadRecords();
  }

  onAdminChange(event: Event): void {
    this.adminId.set((event.target as HTMLSelectElement).value);
    this.refreshFirstPage();
  }

  onActionChange(event: Event): void {
    this.action.set((event.target as HTMLSelectElement).value as AccionAuditoria | '');
    this.refreshFirstPage();
  }

  onEntityChange(event: Event): void {
    this.entity.set((event.target as HTMLSelectElement).value);
    this.refreshFirstPage();
  }

  clearFilters(): void {
    this.entityId.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.adminId.set('');
    this.action.set('');
    this.entity.set('');
    this.dateRangeError.set('');
    this.page.set(1);
    this.loadRecords();
  }

  hasFilters(): boolean {
    return !!(this.entityId() || this.dateFrom() || this.dateTo() || this.adminId() || this.action() || this.entity());
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pageCount()) return;
    this.page.set(page);
    this.loadRecords();
  }

  pageCount(): number {
    return Math.max(1, Math.ceil(this.total() / this.pageSize));
  }

  paginationLabel(): string {
    if (!this.total()) return 'Sin registros';
    const first = (this.page() - 1) * this.pageSize + 1;
    const last = Math.min(this.page() * this.pageSize, this.total());
    return `Mostrando ${first}–${last} de ${this.total()}`;
  }

  adminName(id: string): string {
    return this.adminById().get(id)?.username ?? this.shortenId(id);
  }

  initials(username: string): string {
    const parts = username.trim().split(/[\s._-]+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : parts[0].slice(0, 2)).toLocaleUpperCase('es-EC');
  }

  actionLabel(action: string): string {
    switch (action.toLowerCase()) {
      case 'crear': return 'Crear';
      case 'actualizar': return 'Actualizar';
      case 'eliminar': return 'Eliminar';
      case 'desactivar': return 'Desactivar';
      default: return action;
    }
  }

  actionClass(action: string): 'create' | 'update' | 'delete' | 'other' {
    switch (action.toLowerCase()) {
      case 'crear': return 'create';
      case 'actualizar': return 'update';
      case 'eliminar':
      case 'desactivar': return 'delete';
      default: return 'other';
    }
  }

  shortenId(value: string): string {
    return value.length > 14 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value;
  }

  relativeDate(value: string): string {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return 'Fecha inválida';
    const seconds = Math.round((timestamp - Date.now()) / 1000);
    const absoluteSeconds = Math.abs(seconds);
    const formatter = new Intl.RelativeTimeFormat('es-EC', { numeric: 'auto' });
    if (absoluteSeconds < 60) return formatter.format(seconds, 'second');
    const minutes = Math.round(seconds / 60);
    if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (Math.abs(hours) < 24) return formatter.format(hours, 'hour');
    const days = Math.round(hours / 24);
    if (Math.abs(days) < 30) return formatter.format(days, 'day');
    const months = Math.round(days / 30);
    if (Math.abs(months) < 12) return formatter.format(months, 'month');
    return formatter.format(Math.round(days / 365), 'year');
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Fecha inválida';
    return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  modifiedFields(detail: unknown): string[] | null {
    if (!detail || typeof detail !== 'object' || Array.isArray(detail)) return null;
    const fields = (detail as { camposModificados?: unknown }).camposModificados;
    return Array.isArray(fields) && fields.every((field): field is string => typeof field === 'string') ? fields : null;
  }

  formatDetail(detail: unknown): string {
    return JSON.stringify(detail, null, 2) ?? String(detail);
  }

  private loadAdmins(page: number, accumulated: UsuarioAdmin[], expectedTotal: number | null): void {
    this.subscriptions.add(this.usuariosService.getUsuarios({ page, limit: 50, rol: 'ADMIN' }).subscribe({
      next: (result) => {
        const allAdmins = [...accumulated, ...result.data];
        const totalAdmins = expectedTotal ?? result.total;
        if (allAdmins.length < totalAdmins && result.data.length > 0) {
          this.loadAdmins(page + 1, allAdmins, totalAdmins);
          return;
        }
        this.admins.set(allAdmins);
        this.adminById.set(new Map(allAdmins.map((admin) => [admin.id, admin])));
        this.loadingAdmins.set(false);
        this.adminsError.set('');
      },
      error: (error: HttpErrorResponse) => {
        this.loadingAdmins.set(false);
        this.adminsError.set(this.getErrorMessage(error, 'No se pudo cargar la lista de administradores.'));
      },
    }));
  }

  private refreshFirstPage(): void {
    this.page.set(1);
    this.loadRecords();
  }

  private setDateRangeError(): boolean {
    const from = this.dateFrom();
    const to = this.dateTo();
    if (from && to && from > to) {
      this.dateRangeError.set('La fecha inicial no puede ser posterior a la fecha final.');
      this.loading.set(false);
      return false;
    }
    this.dateRangeError.set('');
    return true;
  }

  private isoDateBoundary(value: string, endOfDay: boolean): string | undefined {
    if (!value) return undefined;
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return undefined;
    return new Date(
      year,
      month - 1,
      day,
      endOfDay ? 23 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 59 : 0,
      endOfDay ? 999 : 0,
    ).toISOString();
  }

  private getErrorMessage(error: HttpErrorResponse, fallback = 'No se pudo completar la solicitud.'): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para consultar la auditoría.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return fallback;
  }
}
