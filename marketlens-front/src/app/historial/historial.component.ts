import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  inject,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';
import * as L from 'leaflet';
import { Negocio } from '../directorio/directorio.service';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import { BusinessDetailModalComponent } from '../shared/business-detail-modal.component';
import { ConsultaPunto } from '../explorar/consulta-punto.service';
import { FavoritoNegocio, HistorialService } from './historial.service';

type HistorialTab = 'historial' | 'favoritos';

const HISTORIAL_LIMIT = 10;

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [GeoportalHeaderComponent, RouterLink, BusinessDetailModalComponent],
  templateUrl: './historial.component.html',
  styleUrl: './historial.component.scss',
})
export class HistorialComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChildren('miniMap') private miniMapElements!: QueryList<ElementRef<HTMLDivElement>>;

  private readonly historialService = inject(HistorialService);
  private readonly router = inject(Router);
  private readonly subscriptions = new Subscription();
  private readonly maps = new Map<string, L.Map>();

  readonly activeTab = signal<HistorialTab>('historial');
  readonly consultas = signal<ConsultaPunto[]>([]);
  readonly favoritos = signal<FavoritoNegocio[]>([]);
  readonly historyTotal = signal(0);
  readonly historyPage = signal(1);
  readonly historyLoading = signal(false);
  readonly favoritesLoading = signal(false);
  readonly historyLoaded = signal(false);
  readonly favoritesLoaded = signal(false);
  readonly loadingMore = signal(false);
  readonly actionError = signal('');
  readonly historyError = signal('');
  readonly favoritesError = signal('');
  readonly selectedBusinessId = signal<string | null>(null);
  readonly menuConsultaId = signal<string | null>(null);
  readonly updatingFavoriteIds = signal<Set<string>>(new Set());
  readonly deletingConsultaIds = signal<Set<string>>(new Set());
  readonly removingFavoriteIds = signal<Set<string>>(new Set());
  readonly historyLimit = HISTORIAL_LIMIT;

  ngOnInit(): void {
    this.loadHistory(1, false);
    this.loadFavorites();
  }

  ngAfterViewInit(): void {
    this.subscriptions.add(this.miniMapElements.changes.subscribe(() => this.renderMiniMaps()));
    this.renderMiniMaps();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.maps.forEach((map) => map.remove());
    this.maps.clear();
  }

  selectTab(tab: HistorialTab): void {
    this.activeTab.set(tab);
  }

  loadEarlierHistory(): void {
    if (this.loadingMore() || this.historyLoading()) return;
    const nextPage = this.historyPage() + 1;
    if (this.historyPage() * this.historyLimit >= this.historyTotal()) return;
    this.loadHistory(nextPage, true);
  }

  toggleMenu(consultaId: string): void {
    this.menuConsultaId.update((current) => current === consultaId ? null : consultaId);
  }

  toggleConsultaFavorite(consulta: ConsultaPunto): void {
    if (this.updatingFavoriteIds().has(consulta.id)) return;
    const esFavorito = !consulta.esFavorito;
    this.setIdInSignal(this.updatingFavoriteIds, consulta.id, true);
    this.consultas.update((items) => items.map((item) =>
      item.id === consulta.id ? { ...item, esFavorito } : item,
    ));

    this.subscriptions.add(
      this.historialService.updateConsultaFavorite(consulta.id, esFavorito).subscribe({
        next: () => this.setIdInSignal(this.updatingFavoriteIds, consulta.id, false),
        error: (error: HttpErrorResponse) => {
          this.consultas.update((items) => items.map((item) =>
            item.id === consulta.id ? { ...item, esFavorito: consulta.esFavorito } : item,
          ));
          this.setIdInSignal(this.updatingFavoriteIds, consulta.id, false);
          this.actionError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  deleteConsulta(consulta: ConsultaPunto): void {
    this.menuConsultaId.set(null);
    if (!confirm('¿Eliminar este registro del historial? Esta acción no se puede deshacer.')) return;
    if (this.deletingConsultaIds().has(consulta.id)) return;

    this.actionError.set('');
    this.setIdInSignal(this.deletingConsultaIds, consulta.id, true);
    this.subscriptions.add(
      this.historialService.deleteConsulta(consulta.id).subscribe({
        next: () => {
          this.consultas.update((items) => items.filter((item) => item.id !== consulta.id));
          this.historyTotal.update((total) => Math.max(0, total - 1));
          this.setIdInSignal(this.deletingConsultaIds, consulta.id, false);
          this.reloadLoadedHistory();
        },
        error: (error: HttpErrorResponse) => {
          this.setIdInSignal(this.deletingConsultaIds, consulta.id, false);
          this.actionError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  removeFavorite(favorite: FavoritoNegocio): void {
    if (this.removingFavoriteIds().has(favorite.negocioId)) return;
    this.actionError.set('');
    this.setIdInSignal(this.removingFavoriteIds, favorite.negocioId, true);
    this.subscriptions.add(
      this.historialService.deleteFavorito(favorite.negocioId).subscribe({
        next: () => {
          this.favoritos.update((items) => items.filter((item) => item.negocioId !== favorite.negocioId));
          this.setIdInSignal(this.removingFavoriteIds, favorite.negocioId, false);
        },
        error: (error: HttpErrorResponse) => {
          this.setIdInSignal(this.removingFavoriteIds, favorite.negocioId, false);
          this.actionError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  openFavorite(favorite: FavoritoNegocio): void {
    this.selectedBusinessId.set(favorite.negocioId);
  }

  closeBusinessDetail(): void {
    this.selectedBusinessId.set(null);
  }

  viewBusinessOnMap(business: Negocio): void {
    this.closeBusinessDetail();
    void this.router.navigate(['/explorar'], {
      queryParams: { lat: business.lat, lng: business.lng },
    });
  }

  showBusinessAnalysis(consulta: ConsultaPunto): void {
    this.closeBusinessDetail();
    void this.router.navigate(['/explorar'], {
      queryParams: { lat: consulta.lat, lng: consulta.lng },
      state: { consulta },
    });
  }

  reopenAnalysis(consulta: ConsultaPunto): void {
    void this.router.navigate(['/explorar'], {
      queryParams: { lat: consulta.lat, lng: consulta.lng },
    });
  }

  coordinates(consulta: ConsultaPunto): string {
    return `${consulta.lat.toFixed(4)}, ${consulta.lng.toFixed(4)}`;
  }

  formatDate(dateString: string): string {
    const timestamp = new Date(dateString).getTime();
    if (!Number.isFinite(timestamp)) return dateString;

    const elapsedSeconds = Math.round((timestamp - Date.now()) / 1000);
    const absoluteSeconds = Math.abs(elapsedSeconds);
    const relative = new Intl.RelativeTimeFormat('es-EC', { numeric: 'auto' });
    if (absoluteSeconds < 60) return relative.format(elapsedSeconds, 'second');
    if (absoluteSeconds < 3600) return relative.format(Math.round(elapsedSeconds / 60), 'minute');
    if (absoluteSeconds < 86400) return relative.format(Math.round(elapsedSeconds / 3600), 'hour');
    if (absoluteSeconds < 7 * 86400) return relative.format(Math.round(elapsedSeconds / 86400), 'day');

    return new Intl.DateTimeFormat('es-EC', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(timestamp);
  }

  getSourceLabel(source: string): string {
    return source === 'OSM' ? 'OpenStreetMap' : 'Verificado en campo';
  }

  private loadHistory(page: number, append: boolean): void {
    if (append) this.loadingMore.set(true);
    else this.historyLoading.set(true);
    this.historyError.set('');

    this.subscriptions.add(
      this.historialService.getConsultas(page, this.historyLimit).subscribe({
        next: (result) => {
          this.consultas.update((current) => append ? [...current, ...result.data] : result.data);
          this.historyTotal.set(result.total);
          this.historyPage.set(result.page);
          this.historyLoading.set(false);
          this.loadingMore.set(false);
          this.historyLoaded.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.historyLoading.set(false);
          this.loadingMore.set(false);
          this.historyError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  private loadFavorites(): void {
    this.favoritesLoading.set(true);
    this.favoritesError.set('');
    this.subscriptions.add(
      this.historialService.getFavoritos().subscribe({
        next: (favorites) => {
          this.favoritos.set(favorites);
          this.favoritesLoading.set(false);
          this.favoritesLoaded.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.favoritesLoading.set(false);
          this.favoritesError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  private reloadLoadedHistory(): void {
    const pageCount = Math.max(1, Math.ceil(this.historyTotal() / this.historyLimit));
    const lastPage = Math.min(this.historyPage(), pageCount);
    this.historyPage.set(lastPage);
    this.historyLoading.set(true);
    this.historyError.set('');
    const requests = Array.from({ length: lastPage }, (_, index) =>
      this.historialService.getConsultas(index + 1, this.historyLimit),
    );

    this.subscriptions.add(
      forkJoin(requests).subscribe({
        next: (pages) => {
          this.consultas.set(pages.flatMap((page) => page.data));
          this.historyTotal.set(pages[0]?.total ?? 0);
          this.historyLoading.set(false);
          this.historyLoaded.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.historyLoading.set(false);
          this.historyError.set(this.getErrorMessage(error));
        },
      }),
    );
  }

  private renderMiniMaps(): void {
    const visibleIds = new Set<string>();
    this.miniMapElements.forEach(({ nativeElement }) => {
      const consultaId = nativeElement.dataset['consultaId'];
      if (!consultaId) return;
      visibleIds.add(consultaId);
      if (this.maps.has(consultaId)) return;

      const consulta = this.consultas().find((item) => item.id === consultaId);
      if (!consulta) return;
      const center = L.latLng(consulta.lat, consulta.lng);
      const radius = consulta.resultado.perfilDemografico.radioMetros;
      const map = L.map(nativeElement, {
        attributionControl: true,
        boxZoom: false,
        doubleClickZoom: false,
        dragging: false,
        keyboard: false,
        scrollWheelZoom: false,
        touchZoom: false,
        zoomControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);
      const circle = L.circle(center, {
        radius,
        color: '#14253B',
        weight: 1.5,
        fillColor: '#14253B',
        fillOpacity: 0.18,
      }).addTo(map);
      L.circleMarker(center, {
        radius: 4,
        color: '#FAF9F6',
        weight: 2,
        fillColor: '#14253B',
        fillOpacity: 1,
      }).addTo(map);
      map.fitBounds(circle.getBounds(), { padding: [14, 14], maxZoom: 16 });
      this.maps.set(consultaId, map);
    });

    this.maps.forEach((map, consultaId) => {
      if (!visibleIds.has(consultaId)) {
        map.remove();
        this.maps.delete(consultaId);
      }
    });
  }

  private setIdInSignal(signalSet: typeof this.updatingFavoriteIds, id: string, add: boolean): void {
    signalSet.update((current) => {
      const next = new Set(current);
      if (add) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión para ver tus registros.';
    return error.message || 'No se pudo completar la operación.';
  }
}
