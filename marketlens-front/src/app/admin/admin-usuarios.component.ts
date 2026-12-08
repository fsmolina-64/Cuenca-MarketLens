import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, ViewChild, ElementRef, inject, signal } from '@angular/core';
import { Subscription, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  RolUsuario,
  UsuarioAdmin,
  UsuarioImportResponse,
  UsuarioImportResult,
  UsuarioUpdate,
  UsuariosPage,
  UsuariosService,
} from './usuarios.service';
import { UsuarioEditModalComponent } from './usuario-edit-modal.component';
import { UsuarioCreateModalComponent } from './usuario-create-modal.component';

type RolFiltro = '' | RolUsuario;
type EstadoFiltro = '' | 'true' | 'false';

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [UsuarioEditModalComponent, UsuarioCreateModalComponent],
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / CUENTAS</span>
        <h1>Usuarios</h1>
        <p>Gestión de cuentas, roles y accesos <span class="count-divider">·</span> <strong>{{ total() }} usuarios registrados</strong></p>
      </div>
      <div class="heading-actions">
        <button class="primary-button" type="button" (click)="creatingUser.set(true)">
          <span aria-hidden="true">+</span>Crear usuario
        </button>
        <button class="secondary-button" type="button" (click)="exportCsv()" [disabled]="exporting()">
          <span aria-hidden="true">↓</span>{{ exporting() ? 'Exportando…' : 'Exportar CSV' }}
        </button>
        <button class="primary-button" type="button" (click)="fileInput.click()" [disabled]="importing()">
          <span aria-hidden="true">↑</span>{{ importing() ? 'Importando…' : 'Importar CSV' }}
        </button>
        <input #fileInput class="file-input" type="file" accept=".csv,text/csv" (change)="onFileSelected($event)" />
      </div>
    </section>

    @if (pageError()) { <div class="notice error" role="alert">{{ pageError() }}</div> }
    @if (pageSuccess()) { <div class="notice success" role="status">{{ pageSuccess() }}</div> }

    <section class="users-card" aria-label="Listado de usuarios">
      <div class="filters">
        <label class="search-field">
          <span class="search-icon" aria-hidden="true">⌕</span>
          <span class="sr-only">Buscar por username o correo electrónico</span>
          <input type="search" [value]="search()" placeholder="Buscar por username o correo electrónico…" (input)="onSearch($event)" />
        </label>
        <label class="select-filter">
          <span class="sr-only">Filtrar por rol</span>
          <select [value]="roleFilter()" (change)="onRoleFilter($event)">
            <option value="">Todos los roles</option>
            <option value="ADMIN">Administrador</option>
            <option value="USUARIO">Usuario</option>
          </select>
        </label>
        <label class="select-filter">
          <span class="sr-only">Filtrar por estado</span>
          <select [value]="stateFilter()" (change)="onStateFilter($event)">
            <option value="">Todos los estados</option>
            <option value="true">Activo</option>
            <option value="false">Inhabilitado</option>
          </select>
        </label>
      </div>

      @if (loading()) {
        <div class="list-state" role="status"><span class="spinner"></span>Cargando usuarios…</div>
      } @else if (users().length === 0) {
        <div class="list-state empty">
          <span aria-hidden="true">⌕</span>
          <strong>No se encontraron usuarios</strong>
          <small>Prueba con otros filtros de búsqueda.</small>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Usuario</th><th>Rol</th><th>Estado</th><th class="actions-heading">Acciones</th></tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr>
                  <td>
                    <div class="user-identity">
                      @if (user.fotoPerfil) {
                        <img class="avatar" [src]="user.fotoPerfil" [alt]="'Foto de ' + user.username" />
                      } @else {
                        <span class="avatar initials" aria-hidden="true">{{ initials(user.username) }}</span>
                      }
                      <span class="user-copy"><strong>{{ user.username }}</strong><small>{{ user.email }}</small></span>
                    </div>
                  </td>
                  <td><span class="role-badge" [class.admin-role]="user.rol === 'ADMIN'">{{ roleLabel(user.rol) }}</span></td>
                  <td><button class="state-switch" type="button" role="switch" [attr.aria-checked]="user.activo" [attr.aria-label]="(user.activo ? 'Desactivar ' : 'Activar ') + user.username" [disabled]="isPending(user.id)" (click)="toggleActive(user)"><span></span><b>{{ user.activo ? 'Activo' : 'Inhabilitado' }}</b></button></td>
                  <td class="actions-cell"><button type="button" class="edit-button" [attr.aria-label]="'Editar ' + user.username" title="Editar usuario" (click)="editUser(user)">✎</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div class="user-cards">
          @for (user of users(); track user.id) {
            <article class="user-card">
              <div class="user-card-heading">
                @if (user.fotoPerfil) {
                  <img class="avatar" [src]="user.fotoPerfil" [alt]="'Foto de ' + user.username" />
                } @else {
                  <span class="avatar initials" aria-hidden="true">{{ initials(user.username) }}</span>
                }
                <span class="user-copy"><strong>{{ user.username }}</strong><small>{{ user.email }}</small></span>
                <button type="button" class="edit-button" [attr.aria-label]="'Editar ' + user.username" (click)="editUser(user)">✎</button>
              </div>
              <div class="user-card-meta">
                <span class="role-badge" [class.admin-role]="user.rol === 'ADMIN'">{{ roleLabel(user.rol) }}</span>
                <button class="state-switch" type="button" role="switch" [attr.aria-checked]="user.activo" [attr.aria-label]="(user.activo ? 'Desactivar ' : 'Activar ') + user.username" [disabled]="isPending(user.id)" (click)="toggleActive(user)"><span></span><b>{{ user.activo ? 'Activo' : 'Inhabilitado' }}</b></button>
              </div>
            </article>
          }
        </div>
      }

      <footer class="pagination">
        <span>{{ paginationLabel() }}</span>
        <div class="page-controls">
          <button type="button" [disabled]="page() <= 1 || loading()" (click)="goToPage(page() - 1)">Anterior</button>
          <span>{{ page() }} / {{ pageCount() }}</span>
          <button type="button" [disabled]="page() >= pageCount() || loading()" (click)="goToPage(page() + 1)">Siguiente</button>
        </div>
      </footer>
    </section>

    @if (editingUser()) {
      <app-usuario-edit-modal
        [user]="editingUser()!"
        (closed)="editingUser.set(null)"
        (saved)="onUserSaved($event)"
      />
    }
    @if (creatingUser()) {
      <app-usuario-create-modal
        (closed)="creatingUser.set(false)"
        (saved)="onUserCreated($event)"
      />
    }

    @if (importResults(); as response) {
      <div class="modal-backdrop" (click)="closeImportResults($event)">
        <section class="results-modal" role="dialog" aria-modal="true" aria-labelledby="import-title" (click)="$event.stopPropagation()">
          <header class="modal-heading">
            <div><span class="eyebrow">IMPORTACIÓN CSV</span><h2 id="import-title">Resultados de importación</h2><p>{{ response.total }} filas procesadas</p></div>
            <button type="button" class="close-button" aria-label="Cerrar resultados" (click)="closeImportResults()">×</button>
          </header>
          <div class="import-results">
            @for (result of response.resultados; track $index) {
              <article class="import-row" [class.import-error]="result.status === 'error'" [class.import-created]="result.status === 'creado'">
                <div class="result-main">
                  <span class="result-status" [class.status-error]="result.status === 'error'">{{ importStatus(result.status) }}</span>
                  <strong>{{ result.username || 'Usuario sin username' }}</strong>
                  <small>{{ result.email || 'Sin correo electrónico' }}</small>
                </div>
                @if (result.status === 'creado' && result.password) {
                  <div class="temporary-password">
                    <span>Contraseña temporal · mostrar y guardar ahora</span>
                    <code>{{ result.password }}</code>
                  </div>
                } @else if (result.status === 'actualizado') {
                  <small class="password-note">Conserva su contraseña actual.</small>
                } @else if (result.error) {
                  <p class="row-error">{{ result.error }}</p>
                }
              </article>
            }
          </div>
          <footer class="modal-footer">
            <p>Las contraseñas temporales solo se muestran en este resultado.</p>
            <button class="primary-button" type="button" (click)="closeImportResults()">Cerrar</button>
          </footer>
        </section>
      </div>
    }
  `,
  styles: [`
    :host { display: block; --navy:#14253b; --slate:#5b5f66; --paper:#faf9f6; }
    * { box-sizing: border-box; }
    button, input, select { font: inherit; }
    .page-heading { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:22px; }
    .eyebrow { color:#78818a; font-size:9px; font-weight:650; letter-spacing:.15em; }
    h1 { margin:8px 0 5px; color:var(--navy); font:600 28px 'IBM Plex Sans',sans-serif; letter-spacing:-.025em; }
    .page-heading p { margin:0; color:var(--slate); font-size:12px; }
    .page-heading p strong { color:#26384b; font-weight:600; }
    .count-divider { margin-inline:3px; color:#b6b2a9; }
    .heading-actions { display:flex; gap:8px; }
    .primary-button,.secondary-button { min-height:37px; display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:0 12px; border:1px solid var(--navy); border-radius:4px; cursor:pointer; font-size:10px; font-weight:600; white-space:nowrap; }
    .primary-button { background:var(--navy); color:#fff; }
    .primary-button:hover:not(:disabled) { background:#203d5c; }
    .secondary-button { border-color:#dedbd4; background:var(--paper); color:#35485d; }
    .secondary-button:hover:not(:disabled) { background:#f0eee8; }
    .primary-button:disabled,.secondary-button:disabled { opacity:.58; cursor:wait; }
    .heading-actions button > span { font-size:14px; font-weight:400; }
    .file-input { display:none; }
    .users-card { overflow:hidden; border:1px solid #e8e5de; border-radius:5px; background:var(--paper); box-shadow:0 2px 9px rgba(27,35,43,.025); }
    .filters { display:grid; grid-template-columns:minmax(180px,1fr) 170px 170px; gap:10px; padding:13px 15px; border-bottom:1px solid #eeece7; background:#f7f6f2; }
    .search-field { min-width:0; height:36px; display:flex; align-items:center; gap:8px; padding:0 10px; border:1px solid #e4e1da; border-radius:4px; background:#fff; }
    .search-icon { color:#7a8591; font-size:20px; line-height:1; transform:rotate(-25deg); }
    .search-field input { width:100%; min-width:0; border:0; outline:0; color:#28384a; font-size:10px; }
    .search-field input::placeholder { color:#979da2; }
    .select-filter select { width:100%; height:36px; padding:0 9px; border:1px solid #e4e1da; border-radius:4px; outline:0; background:#fff; color:#344456; font-size:10px; }
    .select-filter select:focus,.search-field:focus-within { border-color:#687f95; box-shadow:0 0 0 2px rgba(20,37,59,.08); }
    .table-wrap { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; text-align:left; }
    th { height:39px; padding:0 16px; border-bottom:1px solid #eeece7; background:#fbfaf7; color:#72777c; font-size:9px; font-weight:600; letter-spacing:.035em; text-transform:uppercase; }
    td { height:67px; padding:8px 16px; border-bottom:1px solid #f0eee9; color:#344456; font-size:10px; }
    tbody tr:last-child td { border-bottom:0; }
    .user-identity { min-width:220px; display:flex; align-items:center; gap:10px; }
    .avatar { width:34px; height:34px; flex:0 0 34px; display:grid; place-items:center; overflow:hidden; border:1px solid #e8e2d6; border-radius:50%; background:#efede7; color:#34485d; object-fit:cover; }
    .initials { font:600 10px 'IBM Plex Sans',sans-serif; }
    .user-copy { min-width:0; display:grid; gap:4px; }
    .user-copy strong { overflow:hidden; color:#1e2d3e; font-size:10px; font-weight:600; text-overflow:ellipsis; white-space:nowrap; }
    .user-copy small { overflow:hidden; color:#747c82; font-size:9px; text-overflow:ellipsis; white-space:nowrap; }
    .role-badge { display:inline-flex; align-items:center; min-height:22px; padding:0 8px; border:1px solid #dfe3e7; border-radius:3px; background:#edf0f3; color:#405367; font-size:9px; font-weight:550; white-space:nowrap; }
    .role-badge.admin-role { border-color:#d6dde4; background:#14253b; color:#fff; }
    .state-switch { display:inline-flex; align-items:center; gap:8px; padding:0; border:0; background:transparent; color:#45515c; cursor:pointer; font-size:9px; white-space:nowrap; }
    .state-switch > span { position:relative; width:29px; height:16px; border-radius:10px; background:#c9c7c1; transition:background .15s; }
    .state-switch > span::after { content:''; position:absolute; top:2px; left:2px; width:12px; height:12px; border-radius:50%; background:#fff; transition:transform .15s; }
    .state-switch[aria-checked="true"] > span { background:var(--navy); }
    .state-switch[aria-checked="true"] > span::after { transform:translateX(13px); }
    .state-switch:disabled { opacity:.55; cursor:wait; }
    .actions-heading,.actions-cell { width:75px; text-align:center; }
    .edit-button { width:30px; height:30px; display:inline-grid; place-items:center; border:1px solid transparent; border-radius:4px; background:transparent; color:#617081; cursor:pointer; font-size:15px; }
    .edit-button:hover { border-color:#e7e1d3; background:#f6f3ed; color:var(--navy); }
    .list-state { min-height:175px; display:flex; align-items:center; justify-content:center; gap:9px; color:#68717a; font-size:11px; }
    .spinner { width:13px; height:13px; border:1.5px solid #c8c8c3; border-top-color:var(--navy); border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .empty { flex-direction:column; gap:6px; text-align:center; }
    .empty > span { color:#8a969d; font-size:23px; }
    .empty strong { color:#344456; font-size:12px; font-weight:600; }
    .empty small { color:#838680; font-size:10px; }
    .user-cards { display:none; }
    .pagination { min-height:50px; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:8px 16px; border-top:1px solid #eeece7; color:#777d82; font-size:9px; }
    .page-controls { display:flex; align-items:center; gap:8px; }
    .page-controls button { min-height:27px; padding:0 9px; border:1px solid #e1ded7; border-radius:3px; background:#fff; color:#344456; cursor:pointer; font-size:9px; }
    .page-controls button:disabled { opacity:.45; cursor:default; }
    .notice { margin:0 0 13px; padding:10px 12px; border-radius:4px; font-size:11px; line-height:1.5; }
    .notice.error { border:1px solid #ead3d0; background:#fbefed; color:#8d3932; }
    .notice.success { border:1px solid #d5e4d7; background:#edf5ee; color:#42634b; }
    .sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
    .modal-backdrop { position:fixed; z-index:3100; inset:0; display:grid; place-items:center; padding:20px; background:rgba(15,24,34,.55); }
    .results-modal { width:min(100%,650px); max-height:min(90dvh,760px); display:flex; flex-direction:column; overflow:hidden; border:1px solid #e8e5de; border-radius:6px; background:var(--paper); box-shadow:0 20px 60px rgba(0,0,0,.22); }
    .modal-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:15px; padding:19px 21px 14px; border-bottom:1px solid #ece9e2; }
    .modal-heading h2 { margin:5px 0 4px; color:var(--navy); font:600 18px 'IBM Plex Sans',sans-serif; }
    .modal-heading p { margin:0; color:#777d82; font-size:10px; }
    .close-button { width:30px; height:30px; border:1px solid #e2dfd8; border-radius:3px; background:transparent; color:#58616a; cursor:pointer; font-size:21px; line-height:1; }
    .import-results { display:grid; gap:8px; overflow:auto; padding:13px 17px; }
    .import-row { padding:11px; border:1px solid #e9e6df; border-radius:4px; background:#fff; }
    .import-row.import-created { border-color:#d7e4da; background:#fcfefc; }
    .import-row.import-error { border-color:#ead3d0; background:#fffdfc; }
    .result-main { display:grid; grid-template-columns:auto 1fr; align-items:center; gap:4px 9px; }
    .result-status { grid-row:span 2; padding:4px 6px; border-radius:3px; background:#edf5ee; color:#42634b; font-size:8px; font-weight:650; text-transform:uppercase; }
    .result-status.status-error { background:#fbefed; color:#8d3932; }
    .result-main strong { color:#29394a; font-size:10px; }
    .result-main small { color:#737a80; font-size:9px; }
    .temporary-password { display:grid; gap:5px; margin:9px 0 0 61px; }
    .temporary-password span { color:#6c7479; font-size:9px; }
    .temporary-password code { width:fit-content; padding:5px 8px; border:1px solid #d9e3da; border-radius:3px; background:#f2f7f2; color:#2f5b3b; font:600 11px ui-monospace,monospace; user-select:all; }
    .password-note,.row-error { display:block; margin:8px 0 0 61px; color:#6c7479; font-size:9px; }
    .row-error { color:#9a3932; line-height:1.45; }
    .modal-footer { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:12px 20px; border-top:1px solid #ece9e2; background:#faf9f6; }
    .modal-footer p { margin:0; color:#777d82; font-size:9px; line-height:1.45; }
    @media (max-width:1023px) {
      .table-wrap { display:none; }
      .user-cards { display:grid; gap:9px; padding:12px; }
      .user-card { padding:12px; border:1px solid #eeece7; border-radius:4px; background:#fff; }
      .user-card-heading { display:flex; align-items:center; gap:9px; }
      .user-card-heading .user-copy { flex:1; }
      .user-card-meta { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:11px; padding-top:9px; border-top:1px solid #f0eee9; }
    }
    @media (max-width:767px) {
      .page-heading { align-items:flex-start; flex-direction:column; gap:13px; margin-bottom:17px; }
      h1 { font-size:25px; }
      .page-heading p { font-size:11px; }
      .heading-actions { width:100%; }
      .heading-actions button { flex:1; padding-inline:8px; }
      .filters { grid-template-columns:1fr 1fr; padding:11px; gap:8px; }
      .search-field { grid-column:1 / -1; }
      .pagination { align-items:flex-start; flex-direction:column; padding:11px; }
      .page-controls { width:100%; justify-content:space-between; }
      .modal-backdrop { padding:0; }
      .results-modal { width:100%; height:100dvh; max-height:100dvh; border:0; border-radius:0; }
      .modal-heading { padding:15px 16px 12px; }
      .import-results { padding:11px 12px; }
      .modal-footer { align-items:flex-start; flex-direction:column; padding:12px 16px; }
      .modal-footer .primary-button { width:100%; }
    }
    @media (max-width:375px) { .filters { grid-template-columns:1fr; } .search-field { grid-column:auto; } .heading-actions { gap:6px; } .heading-actions button { font-size:9px; } }
    @media (prefers-reduced-motion:reduce) { *,*::before,*::after { animation-duration:.01ms!important; transition-duration:.01ms!important; } }
  `],
})
export class AdminUsuariosComponent implements OnInit, OnDestroy {
  private readonly usuariosService = inject(UsuariosService);
  private readonly subscriptions = new Subscription();
  private readonly searchChanges = new Subject<string>();
  private requestSubscription?: Subscription;
  private readonly pageSize = 10;

  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  readonly users = signal<UsuarioAdmin[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly roleFilter = signal<RolFiltro>('');
  readonly stateFilter = signal<EstadoFiltro>('');
  readonly search = signal('');
  readonly pendingUsers = signal<Set<string>>(new Set());
  readonly editingUser = signal<UsuarioAdmin | null>(null);
  readonly creatingUser = signal(false);
  readonly pageError = signal('');
  readonly pageSuccess = signal('');
  readonly exporting = signal(false);
  readonly importing = signal(false);
  readonly importResults = signal<UsuarioImportResponse | null>(null);

  ngOnInit(): void {
    this.subscriptions.add(this.searchChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
    ).subscribe((search) => {
      this.search.set(search);
      this.page.set(1);
      this.loadUsers();
    }));
    this.loadUsers();
  }

  ngOnDestroy(): void {
    this.requestSubscription?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  loadUsers(): void {
    this.requestSubscription?.unsubscribe();
    this.loading.set(true);
    this.pageError.set('');
    this.requestSubscription = this.usuariosService.getUsuarios({
      page: this.page(),
      limit: this.pageSize,
      rol: this.roleFilter() || undefined,
      activo: this.stateFilter() === '' ? undefined : this.stateFilter() === 'true',
      search: this.search(),
    }).subscribe({
      next: (result: UsuariosPage) => {
        this.users.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.users.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudieron cargar los usuarios.'));
      },
    });
  }

  onSearch(event: Event): void {
    this.searchChanges.next((event.target as HTMLInputElement).value);
  }

  onRoleFilter(event: Event): void {
    this.roleFilter.set((event.target as HTMLSelectElement).value as RolFiltro);
    this.page.set(1);
    this.loadUsers();
  }

  onStateFilter(event: Event): void {
    this.stateFilter.set((event.target as HTMLSelectElement).value as EstadoFiltro);
    this.page.set(1);
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pageCount()) return;
    this.page.set(page);
    this.loadUsers();
  }

  pageCount(): number {
    return Math.max(1, Math.ceil(this.total() / this.pageSize));
  }

  paginationLabel(): string {
    if (!this.total()) return 'Sin usuarios';
    const first = (this.page() - 1) * this.pageSize + 1;
    const last = Math.min(this.page() * this.pageSize, this.total());
    return `Mostrando ${first}–${last} de ${this.total()} usuarios`;
  }

  initials(username: string): string {
    const parts = username.trim().split(/[\s._-]+/).filter(Boolean);
    if (!parts.length) return '?';
    return parts.length > 1
      ? `${parts[0][0]}${parts[1][0]}`.toLocaleUpperCase('es-EC')
      : parts[0].slice(0, 2).toLocaleUpperCase('es-EC');
  }

  roleLabel(role: RolUsuario): string {
    return role === 'ADMIN' ? 'Administrador' : 'Usuario';
  }

  isPending(id: string): boolean {
    return this.pendingUsers().has(id);
  }

  toggleActive(user: UsuarioAdmin): void {
    if (this.isPending(user.id)) return;
    this.updateUser(user, { activo: !user.activo }, true);
  }

  editUser(user: UsuarioAdmin): void {
    this.pageError.set('');
    this.editingUser.set(user);
  }

  onUserSaved(updated: Partial<UsuarioAdmin> & Pick<UsuarioAdmin, 'id' | 'email' | 'username' | 'rol' | 'activo'>): void {
    this.mergeUser(updated);
    this.editingUser.set(null);
    this.pageSuccess.set('Los cambios del usuario se guardaron correctamente.');
    this.loadUsers();
  }

  onUserCreated(created: UsuarioAdmin): void {
    this.creatingUser.set(false);
    this.pageSuccess.set(`Usuario "${created.username}" creado correctamente.`);
    this.loadUsers();
  }

  exportCsv(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.pageError.set('');
    this.subscriptions.add(this.usuariosService.exportarCSV().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'usuarios_export.csv';
        anchor.click();
        URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.exporting.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo exportar el CSV de usuarios.'));
      },
    }));
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.importing()) return;
    this.pageError.set('');
    this.pageSuccess.set('');
    this.importing.set(true);
    this.subscriptions.add(this.usuariosService.importarCSV(file).subscribe({
      next: (response) => {
        this.importing.set(false);
        this.importResults.set(response);
        this.loadUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.importing.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo importar el archivo CSV.'));
      },
    }));
  }

  importStatus(status: UsuarioImportResult['status']): string {
    if (status === 'creado') return 'Creado';
    if (status === 'actualizado') return 'Actualizado';
    return 'Error';
  }

  closeImportResults(event?: MouseEvent): void {
    if (event && event.target !== event.currentTarget) return;
    this.importResults.set(null);
  }

  private updateUser(user: UsuarioAdmin, changes: UsuarioUpdate, optimistic: boolean): void {
    const previous = user;
    const updatedUser = { ...user, ...changes };
    if (optimistic) this.mergeUser(updatedUser);
    const pending = new Set(this.pendingUsers());
    pending.add(user.id);
    this.pendingUsers.set(pending);
    this.pageError.set('');
    this.pageSuccess.set('');

    this.subscriptions.add(this.usuariosService.updateUsuario(user.id, changes).subscribe({
      next: (response) => {
        this.removePending(user.id);
        this.mergeUser({ ...updatedUser, ...response });
        this.pageSuccess.set(changes.activo === undefined
          ? 'Los cambios del usuario se guardaron correctamente.'
          : `Cuenta ${changes.activo ? 'activada' : 'desactivada'} correctamente.`);
        this.loadUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.removePending(user.id);
        this.mergeUser(previous);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo actualizar el usuario.'));
      },
    }));
  }

  private mergeUser(updated: Partial<UsuarioAdmin> & Pick<UsuarioAdmin, 'id'>): void {
    this.users.update((items) => items.map((item) => item.id === updated.id ? { ...item, ...updated } : item));
  }

  private removePending(id: string): void {
    const pending = new Set(this.pendingUsers());
    pending.delete(id);
    this.pendingUsers.set(pending);
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar usuarios.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return fallback;
  }
}
