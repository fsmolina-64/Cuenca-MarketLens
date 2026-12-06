import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DashboardResumen, DashboardService, ActividadAdmin } from './dashboard.service';

const ACTIVITY_LIMITS = [10, 25, 50] as const;

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / ESTADO GENERAL</span>
        <h1>Dashboard General</h1>
        <p>Estado general del catastro y actividad administrativa de El Cebollar.</p>
      </div>
      <label class="limit-select">
        <span>Mostrar últimas</span>
        <select [value]="activityLimit()" (change)="setActivityLimit($event)">
          @for (limit of activityLimits; track limit) { <option [value]="limit">{{ limit }}</option> }
        </select>
        <span>actividades</span>
      </label>
    </section>

    @if (errorMessage()) {
      <div class="notice error" role="alert">
        <span>{{ errorMessage() }}</span>
        <button type="button" (click)="loadDashboard()">Reintentar</button>
      </div>
    }
    @if (profileError()) { <div class="notice profile-notice" role="status">{{ profileError() }}</div> }

    @if (loading() && !dashboard()) {
      <div class="loading-state" role="status"><span class="spinner"></span>Cargando datos del dashboard…</div>
    } @else if (dashboard(); as data) {
      <section class="stats-grid" aria-label="Conteos del sistema">
        <article class="stat-card">
          <div class="stat-heading"><span>Usuarios Activos</span><span class="stat-icon users-icon" aria-hidden="true">♙</span></div>
          <strong class="stat-value">{{ formatNumber(data.conteos.usuariosActivos) }}</strong>
          <small>Cuentas habilitadas actualmente</small>
        </article>
        <article class="stat-card">
          <div class="stat-heading"><span>Negocios Registrados</span><span class="stat-icon business-icon" aria-hidden="true">▦</span></div>
          <strong class="stat-value">{{ formatNumber(data.conteos.negociosVisibles + data.conteos.negociosOcultos) }}</strong>
          <small>{{ formatNumber(data.conteos.negociosVisibles) }} visibles / {{ formatNumber(data.conteos.negociosOcultos) }} ocultos</small>
        </article>
        <article class="stat-card">
          <div class="stat-heading"><span>Consultas Realizadas</span><span class="stat-icon query-icon" aria-hidden="true">⌖</span></div>
          <strong class="stat-value">{{ formatNumber(data.conteos.consultasRealizadas) }}</strong>
          <small>Total acumulado</small>
        </article>
      </section>

      <section class="data-card" aria-labelledby="data-title">
        <header class="section-heading">
          <div><span class="section-mark" aria-hidden="true"></span><h2 id="data-title">Completitud de Datos</h2></div>
          <p>Estado del levantamiento y datos de referencia</p>
        </header>
        <div class="coverage-grid">
          <article class="coverage-item">
            <span class="coverage-label">Sectores censales cargados</span>
            <strong>{{ formatNumber(data.coberturaDatos.sectoresCensalesCargados) }}</strong>
          </article>
          <article class="coverage-item">
            <span class="coverage-label">Población censada acumulada</span>
            <strong>{{ formatNumber(data.coberturaDatos.poblacionTotalCensada) }}</strong>
          </article>
          <article class="coverage-item">
            <span class="coverage-label">Categorías con grupo asignado</span>
            <strong>{{ formatNumber(data.coberturaDatos.categoriasConGrupo) }} <small>/ {{ formatNumber(data.coberturaDatos.categoriasTotal) }}</small></strong>
            <span class="coverage-footnote">{{ formatNumber(data.coberturaDatos.categoriasSinGrupo) }} sin grupo asignado</span>
          </article>
        </div>
      </section>

      <section class="activity-card" aria-labelledby="activity-title">
        <header class="section-heading activity-heading">
          <div><span class="section-mark" aria-hidden="true"></span><h2 id="activity-title">Actividad Administrativa Reciente</h2></div>
          <a routerLink="/admin/auditoria">Ver registro completo en Auditoría <span aria-hidden="true">→</span></a>
        </header>

        @if (loading()) {
          <div class="activity-loading"><span class="spinner"></span>Actualizando actividad…</div>
        } @else if (data.actividadReciente.length === 0) {
          <div class="activity-empty">No hay actividad administrativa para mostrar.</div>
        } @else {
          <div class="activity-table-wrap">
            <table>
              <thead><tr><th>Fecha</th><th>Acción</th><th>Entidad</th><th>Administrador</th><th>Detalle</th></tr></thead>
              <tbody>
                @for (activity of data.actividadReciente; track activity.id) {
                  <tr>
                    <td class="date-cell" [attr.title]="formatDate(activity.fecha)">{{ relativeDate(activity.fecha) }}</td>
                    <td><span class="action-badge" [class.action-create]="actionClass(activity.accion) === 'create'" [class.action-update]="actionClass(activity.accion) === 'update'" [class.action-delete]="actionClass(activity.accion) === 'delete'">{{ actionLabel(activity.accion) }}</span></td>
                    <td><span class="entity-name">{{ activity.entidad }}</span><code [attr.title]="activity.entidadId">{{ shortenId(activity.entidadId) }}</code></td>
                    <td [attr.title]="activity.adminId">{{ activity.adminId === currentAdminId() ? 'Tú' : shortenId(activity.adminId) }}</td>
                    <td>
                      <details class="detail-disclosure">
                        <summary>Ver JSON</summary>
                        <pre>{{ formatDetail(activity.detalle) }}</pre>
                      </details>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="activity-cards">
            @for (activity of data.actividadReciente; track activity.id) {
              <article class="activity-item">
                <header>
                  <span class="action-badge" [class.action-create]="actionClass(activity.accion) === 'create'" [class.action-update]="actionClass(activity.accion) === 'update'" [class.action-delete]="actionClass(activity.accion) === 'delete'">{{ actionLabel(activity.accion) }}</span>
                  <time [attr.datetime]="activity.fecha" [attr.title]="formatDate(activity.fecha)">{{ relativeDate(activity.fecha) }}</time>
                </header>
                <div class="activity-entity"><strong>{{ activity.entidad }}</strong><code [attr.title]="activity.entidadId">{{ shortenId(activity.entidadId) }}</code></div>
                <div class="activity-admin">Administrador: <span [attr.title]="activity.adminId">{{ activity.adminId === currentAdminId() ? 'Tú' : shortenId(activity.adminId) }}</span></div>
                <details class="detail-disclosure">
                  <summary>Ver detalle JSON</summary>
                  <pre>{{ formatDetail(activity.detalle) }}</pre>
                </details>
              </article>
            }
          </div>
        }
      </section>
    }
  `,
  styles: [`
    :host { display:block; --navy:#14253b; --slate:#5b5f66; --paper:#faf9f6; --beige:#e7e1d3; }
    * { box-sizing:border-box; }
    .page-heading { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-bottom:21px; }
    .eyebrow { color:#78818a; font-size:9px; font-weight:650; letter-spacing:.15em; }
    h1 { margin:8px 0 5px; color:var(--navy); font:600 28px 'IBM Plex Sans',sans-serif; letter-spacing:-.025em; }
    .page-heading p { margin:0; color:var(--slate); font-size:12px; }
    .limit-select { display:flex; align-items:center; gap:7px; color:#626a71; font-size:10px; white-space:nowrap; }
    .limit-select select { height:34px; min-width:62px; padding:0 8px; border:1px solid #dedbd4; border-radius:4px; background:var(--paper); color:#28384a; font:600 10px Inter,sans-serif; }
    .stats-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:13px; margin-bottom:16px; }
    .stat-card,.data-card,.activity-card { border:1px solid #e8e5de; border-radius:5px; background:var(--paper); box-shadow:0 2px 9px rgba(27,35,43,.025); }
    .stat-card { min-height:128px; padding:16px 17px 14px; }
    .stat-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; color:#5f6870; font-size:10px; font-weight:550; }
    .stat-icon { width:27px; height:27px; display:grid; place-items:center; border-radius:4px; background:#f0eee8; color:#344b63; font-size:14px; }
    .stat-value { display:block; margin-top:10px; color:var(--navy); font:600 26px/1 'IBM Plex Sans',sans-serif; letter-spacing:-.03em; }
    .stat-card small { display:block; margin-top:8px; color:#777d82; font-size:9px; line-height:1.4; }
    .data-card,.activity-card { margin-bottom:16px; }
    .section-heading { min-height:55px; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:12px 17px; border-bottom:1px solid #eeece7; }
    .section-heading > div { display:flex; align-items:center; gap:9px; }
    .section-mark { width:6px; height:6px; flex:0 0 6px; border-radius:50%; background:var(--navy); }
    .section-heading h2 { margin:0; color:#26384b; font:600 13px 'IBM Plex Sans',sans-serif; }
    .section-heading p { margin:0; color:#82868a; font-size:9px; }
    .coverage-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); }
    .coverage-item { min-height:83px; display:flex; flex-direction:column; justify-content:center; gap:8px; padding:13px 17px; border-right:1px solid #efede8; }
    .coverage-item:last-child { border-right:0; }
    .coverage-label { color:#737a80; font-size:9px; }
    .coverage-item strong { color:var(--navy); font:600 20px/1 'IBM Plex Sans',sans-serif; }
    .coverage-item strong small { color:#84898d; font:500 11px Inter,sans-serif; }
    .coverage-footnote { color:#8a8b88; font-size:9px; }
    .activity-heading a { color:#344e69; font-size:9px; text-decoration:none; white-space:nowrap; }
    .activity-heading a:hover { text-decoration:underline; text-underline-offset:3px; }
    .activity-heading a span { margin-left:3px; }
    .activity-table-wrap { overflow-x:auto; }
    table { width:100%; border-collapse:collapse; text-align:left; }
    th { height:36px; padding:0 12px; border-bottom:1px solid #eeece7; background:#fbfaf7; color:#74797d; font-size:8px; font-weight:650; letter-spacing:.05em; text-transform:uppercase; white-space:nowrap; }
    td { min-height:50px; padding:9px 12px; border-bottom:1px solid #f0eee9; color:#48535d; font-size:9px; vertical-align:middle; }
    tbody tr:last-child td { border-bottom:0; }
    .date-cell { min-width:115px; color:#68727b; white-space:nowrap; }
    .action-badge { display:inline-flex; min-height:20px; align-items:center; padding:0 7px; border:1px solid #dfe3e7; border-radius:3px; background:#edf0f3; color:#425365; font-size:8px; font-weight:600; white-space:nowrap; }
    .action-create { border-color:#d6e5d9; background:#edf5ee; color:#416149; }
    .action-update { border-color:#d5dfeb; background:#edf2f8; color:#3e5b7a; }
    .action-delete { border-color:#ead3d0; background:#fbefed; color:#93443d; }
    .entity-name { display:block; color:#334457; font-size:9px; font-weight:600; }
    code { color:#778087; font:8px ui-monospace,Consolas,monospace; }
    .detail-disclosure { min-width:78px; }
    .detail-disclosure summary { color:#4b6177; cursor:pointer; font-size:9px; white-space:nowrap; }
    .detail-disclosure pre { position:relative; z-index:2; width:min(430px,65vw); max-height:220px; overflow:auto; margin:7px 0 0; padding:9px; border:1px solid #e6e2d9; border-radius:3px; background:#f5f3ee; color:#344456; font:9px/1.5 ui-monospace,Consolas,monospace; white-space:pre-wrap; overflow-wrap:anywhere; }
    .activity-cards { display:none; }
    .activity-empty,.activity-loading,.loading-state { min-height:110px; display:flex; align-items:center; justify-content:center; gap:9px; color:#737a80; font-size:11px; }
    .loading-state { min-height:210px; }
    .spinner { width:14px; height:14px; border:1.5px solid #c8c8c3; border-top-color:var(--navy); border-radius:50%; animation:spin .7s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .notice { margin:0 0 13px; padding:10px 12px; border-radius:4px; font-size:10px; line-height:1.5; }
    .notice.error { display:flex; align-items:center; justify-content:space-between; gap:12px; border:1px solid #ead3d0; background:#fbefed; color:#8d3932; }
    .notice.error button { border:0; background:transparent; color:#77342e; cursor:pointer; font-size:10px; font-weight:650; text-decoration:underline; }
    .profile-notice { border:1px solid #e8e1cb; background:#f7f3e7; color:#6f5c2c; }
    @media(max-width:1023px) {
      .stats-grid { gap:9px; }
      .stat-card { padding-inline:13px; }
      .section-heading { padding-inline:13px; }
      th,td { padding-inline:9px; }
    }
    @media(max-width:767px) {
      .page-heading { align-items:flex-start; flex-direction:column; gap:12px; margin-bottom:16px; }
      h1 { font-size:25px; }
      .page-heading p { font-size:11px; line-height:1.5; }
      .limit-select { align-self:flex-end; }
      .stats-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .stat-card { min-height:119px; padding:13px; }
      .stat-heading { font-size:9px; }
      .stat-value { font-size:23px; }
      .coverage-grid { grid-template-columns:1fr; }
      .coverage-item { min-height:68px; border-right:0; border-bottom:1px solid #efede8; padding:11px 14px; }
      .coverage-item:last-child { border-bottom:0; }
      .section-heading { align-items:flex-start; flex-direction:column; gap:8px; padding:12px 13px; }
      .section-heading h2 { font-size:12px; }
      .activity-heading { flex-direction:column; align-items:stretch; }
      .activity-heading a { align-self:flex-start; }
      .activity-table-wrap { display:none; }
      .activity-cards { display:grid; gap:8px; padding:10px; }
      .activity-item { padding:11px; border:1px solid #eeece7; border-radius:4px; background:#fff; }
      .activity-item > header { display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .activity-item time { color:#737a80; font-size:9px; }
      .activity-entity { display:flex; align-items:center; gap:8px; margin-top:10px; }
      .activity-entity strong { color:#334457; font-size:10px; }
      .activity-admin { margin-top:6px; color:#757c82; font-size:9px; }
      .activity-admin span { color:#344456; }
      .activity-item .detail-disclosure { margin-top:10px; }
      .activity-item .detail-disclosure pre { width:100%; max-height:180px; }
      .notice.error { align-items:flex-start; }
    }
    @media(max-width:420px) {
      .stats-grid { grid-template-columns:1fr; }
      .stat-card { min-height:105px; }
      .activity-item .detail-disclosure pre { font-size:8px; }
    }
    @media(prefers-reduced-motion:reduce) { *,*::before,*::after { animation-duration:.01ms!important; transition-duration:.01ms!important; } }
  `],
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(DashboardService);
  private readonly auth = inject(AuthService);
  private readonly subscriptions = new Subscription();
  private dashboardRequest?: Subscription;
  readonly activityLimits = ACTIVITY_LIMITS;
  readonly activityLimit = signal<number>(10);
  readonly dashboard = signal<DashboardResumen | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');
  readonly currentAdminId = signal('');
  readonly profileError = signal('');

  ngOnInit(): void {
    this.loadDashboard();
    this.subscriptions.add(this.auth.obtenerPerfil().subscribe({
      next: (profile) => {
        this.currentAdminId.set(profile.id);
        this.profileError.set('');
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 401) return;
        this.profileError.set('No se pudo identificar la cuenta administradora para distinguir sus acciones en la bitácora.');
      },
    }));
  }

  ngOnDestroy(): void {
    this.dashboardRequest?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  loadDashboard(): void {
    this.dashboardRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.dashboardRequest = this.dashboardService.getResumen(this.activityLimit()).subscribe({
      next: (result) => {
        this.dashboard.set(result);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  setActivityLimit(event: Event): void {
    const limit = Number((event.target as HTMLSelectElement).value);
    if (!ACTIVITY_LIMITS.includes(limit as (typeof ACTIVITY_LIMITS)[number])) return;
    this.activityLimit.set(limit);
    this.loadDashboard();
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 0 }).format(value);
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

  shortenId(value: string): string {
    return value.length > 14 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value;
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

  formatDetail(detail: unknown): string {
    return JSON.stringify(detail, null, 2) ?? String(detail);
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para consultar el dashboard.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return 'No se pudieron cargar los datos del dashboard.';
  }
}
