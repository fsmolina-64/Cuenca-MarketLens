import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { EstadoReporte, ReporteFallo, ReportesFalloService, TipoFallo } from '../shared/reportes-fallo.service';

@Component({
  selector: 'app-admin-reportes',
  standalone: true,
  template: `
    <section class="page-heading">
      <div>
        <span class="eyebrow">ADMINISTRACIÓN / EL CEBOLLAR</span>
        <h1>Reportes de fallo</h1>
        <p>Fallos reportados por los usuarios de la plataforma.</p>
      </div>
    </section>

    @if (pageError()) { <div class="notice error" role="alert">{{ pageError() }}</div> }
    @if (successMessage()) { <div class="notice success" role="status">{{ successMessage() }}</div> }

    <section class="listing-card" aria-label="Listado de reportes de fallo">
      <div class="listing-top">
        <div><h2>Reportes recibidos</h2><p>Mostrando {{ reports().length }} de {{ total() }} reportes</p></div>
      </div>
      <div class="filters">
        <label>
          <span>Estado</span>
          <select [value]="stateFilter()" (change)="setStateFilter($event)">
            <option value="">Todos</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="RESUELTO">Resuelto</option>
          </select>
        </label>
      </div>

      @if (loading()) {
        <div class="list-state" role="status"><span class="spinner"></span> Cargando reportes…</div>
      } @else if (reports().length === 0 && pageError()) {
        <div class="list-state" role="status">No fue posible cargar el listado.</div>
      } @else if (reports().length === 0) {
        <div class="list-state empty">
          <span class="empty-mark" aria-hidden="true">⌕</span>
          <strong>No hay reportes para este filtro</strong>
        </div>
      } @else {
        <div class="desktop-table-wrap">
          <table>
            <thead>
              <tr><th>Usuario</th><th>Tipo de fallo</th><th>Descripción</th><th>Fecha</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody>
              @for (report of reports(); track report.id) {
                <tr>
                  <td><strong class="report-username">{{ report.usuario.username }}</strong></td>
                  <td><span class="type-badge">{{ typeLabel(report.tipo) }}</span></td>
                  <td class="description-cell"><span class="description-text" [attr.title]="report.descripcion">{{ report.descripcion }}</span></td>
                  <td><time>{{ formatDate(report.createdAt) }}</time></td>
                  <td><span class="estado-badge" [class.pendiente]="report.estado === 'PENDIENTE'" [class.resuelto]="report.estado === 'RESUELTO'">{{ stateLabel(report.estado) }}</span></td>
                  <td>
                    <div class="row-actions">
                      @if (report.estado === 'PENDIENTE') {
                        <button type="button" class="resolve-action" [attr.aria-label]="'Marcar como resuelto: ' + report.usuario.username" title="Marcar como resuelto" [disabled]="isResolvePending(report.id)" (click)="marcarResuelto(report)">✓</button>
                      }
                      <button type="button" class="delete-action" [attr.aria-label]="'Eliminar reporte de ' + report.usuario.username" title="Eliminar reporte" (click)="requestDelete(report)">⌫</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="business-cards">
          @for (report of reports(); track report.id) {
            <article class="business-card">
              <div class="card-title-row">
                <div class="card-title">
                  <strong>{{ report.usuario.username }}</strong>
                  <span class="type-badge">{{ typeLabel(report.tipo) }}</span>
                </div>
                <span class="estado-badge" [class.pendiente]="report.estado === 'PENDIENTE'" [class.resuelto]="report.estado === 'RESUELTO'">{{ stateLabel(report.estado) }}</span>
              </div>
              <p class="description-text card-description" [attr.title]="report.descripcion">{{ report.descripcion }}</p>
              <div class="card-meta">
                <time>{{ formatDate(report.createdAt) }}</time>
                <div class="row-actions">
                  @if (report.estado === 'PENDIENTE') {
                    <button type="button" class="resolve-action" [attr.aria-label]="'Marcar como resuelto: ' + report.usuario.username" title="Marcar como resuelto" [disabled]="isResolvePending(report.id)" (click)="marcarResuelto(report)">✓</button>
                  }
                  <button type="button" class="delete-action" [attr.aria-label]="'Eliminar reporte de ' + report.usuario.username" title="Eliminar reporte" (click)="requestDelete(report)">⌫</button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </section>

    @if (deleteTarget(); as target) {
      <div class="dialog-backdrop" (click)="closeDeleteDialog($event)">
        <section class="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" (click)="$event.stopPropagation()">
          <span class="delete-symbol" aria-hidden="true">!</span>
          <h2 id="delete-title">Eliminar reporte</h2>
          <p>¿Eliminar este reporte? Esta acción no se puede deshacer.</p>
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
    :host { display: block; --navy: #14253b; --slate: #5b5f66; --paper: #faf9f6; }
    * { box-sizing: border-box; }
    button, select { font: inherit; }
    .page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-bottom: 23px; }
    .eyebrow { color: #78818a; font-size: 9px; font-weight: 650; letter-spacing: .15em; }
    h1 { margin: 8px 0 5px; color: var(--navy); font: 600 28px 'IBM Plex Sans', sans-serif; letter-spacing: -.025em; }
    .page-heading p { margin: 0; color: var(--slate); font-size: 12px; }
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
    .report-username { color: #1d2b3a; font-size: 10px; font-weight: 600; }
    .type-badge { display: inline-flex; align-items: center; padding: 4px 7px; border: 1px solid #e6e1d7; border-radius: 3px; background: #f1eee7; color: #485563; font-size: 9px; white-space: nowrap; }
    .estado-badge { display: inline-block; padding: 4px 7px; border-radius: 10px; font-size: 9px; white-space: nowrap; }
    .estado-badge.pendiente { background: #f5e9df; color: #8a5a2e; }
    .estado-badge.resuelto { background: #e3ede3; color: #3f6349; }
    .description-cell { max-width: 370px; }
    .description-text { display: block; overflow: hidden; max-width: 370px; color: #46505a; text-overflow: ellipsis; white-space: nowrap; }
    .row-actions { display: flex; justify-content: flex-end; gap: 5px; }
    .row-actions button { width: 29px; height: 29px; border: 1px solid transparent; border-radius: 3px; background: transparent; color: #67717a; cursor: pointer; font-size: 15px; }
    .row-actions button:hover:not(:disabled) { border-color: #e7e1d3; background: #f6f3ed; color: var(--navy); }
    .row-actions .resolve-action { color: #42634b; }
    .row-actions .delete-action { color: #9a5c55; }
    .row-actions button:disabled { opacity: .55; cursor: wait; }
    .list-state { min-height: 175px; display: flex; align-items: center; justify-content: center; gap: 9px; color: #68717a; font-size: 11px; }
    .empty { flex-direction: column; gap: 7px; padding: 20px; text-align: center; }
    .empty strong { color: #344456; font-size: 12px; font-weight: 600; }
    .empty-mark { color: #8a969d; font-size: 23px; }
    .spinner { width: 13px; height: 13px; border: 1.5px solid #c8c8c3; border-top-color: var(--navy); border-radius: 50%; animation: spin .7s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .business-cards { display: none; }
    .business-card { padding: 12px; border: 1px solid #eeece7; border-radius: 4px; background: #fff; }
    .card-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 9px; }
    .card-title { flex: 1; min-width: 0; display: grid; justify-items: start; gap: 7px; }
    .card-title > strong { color: #203147; font-size: 11px; }
    .card-description { display: -webkit-box; margin: 10px 0; overflow: hidden; white-space: normal; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .card-meta { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 8px; border-top: 1px solid #f0eee9; }
    .card-meta time, time { color: #7a7d80; font-size: 9px; white-space: nowrap; }
    .notice { margin: 0 0 14px; padding: 10px 12px; border-radius: 4px; font-size: 11px; line-height: 1.45; }
    .notice.error { border: 1px solid #ead3d0; background: #fbefed; color: #8d3932; }
    .notice.success { border: 1px solid #d5e4d7; background: #edf5ee; color: #42634b; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
    .dialog-backdrop { position: fixed; z-index: 3000; inset: 0; display: grid; place-items: center; padding: 20px; background: rgba(15,24,34,.55); }
    .delete-dialog { width: min(100%, 430px); padding: 24px; border: 1px solid #e8e5de; border-radius: 6px; background: var(--paper); box-shadow: 0 18px 55px rgba(0,0,0,.2); }
    .delete-symbol { width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid #e4c9c5; border-radius: 50%; color: #a64339; font-weight: 700; }
    .delete-dialog h2 { margin: 14px 0 7px; color: var(--navy); font: 600 17px 'IBM Plex Sans', sans-serif; }
    .delete-dialog p { margin: 0; color: #5b5f66; font-size: 11px; line-height: 1.65; }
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
export class AdminReportesComponent implements OnInit, OnDestroy {
  private readonly reportesFallo = inject(ReportesFalloService);
  private readonly subscriptions = new Subscription();
  private loadSubscription?: Subscription;

  readonly reports = signal<ReporteFallo[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly pageError = signal('');
  readonly successMessage = signal('');
  readonly stateFilter = signal<'' | EstadoReporte>('');
  readonly pendingResolve = signal<Set<string>>(new Set());
  readonly deleteTarget = signal<ReporteFallo | null>(null);
  readonly deleteError = signal('');
  readonly deleting = signal(false);

  ngOnInit(): void {
    this.loadReports();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadReports(): void {
    this.loading.set(true);
    this.pageError.set('');
    this.loadSubscription?.unsubscribe();
    this.loadSubscription = this.reportesFallo.getReportes(this.stateFilter() || undefined).subscribe({
      next: (result) => {
        this.reports.set(result.data);
        this.total.set(result.total);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.reports.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudieron cargar los reportes.'));
      },
    });
    this.subscriptions.add(this.loadSubscription);
  }

  setStateFilter(event: Event): void {
    this.stateFilter.set((event.target as HTMLSelectElement).value as '' | EstadoReporte);
    this.successMessage.set('');
    this.loadReports();
  }

  typeLabel(type: TipoFallo): string {
    const labels: Record<TipoFallo, string> = {
      ERROR_DATOS: 'Error de datos incorrectos',
      FALLA_TECNICA: 'Falla técnica del sistema',
      PROBLEMA_DISENO: 'Problema de diseño o visualización',
      OTRO: 'Otro',
    };
    return labels[type];
  }

  stateLabel(state: EstadoReporte): string {
    return state === 'PENDIENTE' ? 'Pendiente' : 'Resuelto';
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(new Date(date));
  }

  isResolvePending(id: string): boolean {
    return this.pendingResolve().has(id);
  }

  marcarResuelto(report: ReporteFallo): void {
    if (report.estado !== 'PENDIENTE' || this.isResolvePending(report.id)) return;
    this.setResolvePending(report.id, true);
    this.pageError.set('');
    this.successMessage.set('');
    this.subscriptions.add(this.reportesFallo.marcarResuelto(report.id).subscribe({
      next: () => {
        this.setResolvePending(report.id, false);
        this.successMessage.set('El reporte se marcó como resuelto.');
        this.loadReports();
      },
      error: (error: HttpErrorResponse) => {
        this.setResolvePending(report.id, false);
        this.pageError.set(this.getErrorMessage(error, 'No se pudo actualizar el estado del reporte.'));
      },
    }));
  }

  requestDelete(report: ReporteFallo): void {
    this.deleteError.set('');
    this.deleteTarget.set(report);
  }

  closeDeleteDialog(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.deleting()) this.deleteTarget.set(null);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target || this.deleting()) return;
    this.deleting.set(true);
    this.deleteError.set('');
    this.pageError.set('');
    this.successMessage.set('');
    this.subscriptions.add(this.reportesFallo.eliminarReporte(target.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.successMessage.set('El reporte se eliminó permanentemente.');
        this.loadReports();
      },
      error: (error: HttpErrorResponse) => {
        this.deleting.set(false);
        this.deleteError.set(this.getErrorMessage(error, 'No se pudo eliminar el reporte.'));
      },
    }));
  }

  private setResolvePending(id: string, pending: boolean): void {
    const ids = new Set(this.pendingResolve());
    if (pending) ids.add(id);
    else ids.delete(id);
    this.pendingResolve.set(ids);
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión nuevamente.';
    if (error.status === 403) return 'Tu cuenta no tiene permisos para administrar reportes de fallo.';
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    return fallback;
  }
}
