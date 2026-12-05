import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import * as L from 'leaflet';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import { ConsultaPunto } from '../explorar/consulta-punto.service';
import { CompararService } from './comparar.service';

type SelectorPanel = 'menu' | 'favoritos' | 'nuevo' | null;

const RADIOS_METROS = [250, 500, 1000];
const MAX_PUNTOS = 3;
const MIN_PUNTOS = 2;

@Component({
  selector: 'app-comparar',
  standalone: true,
  imports: [GeoportalHeaderComponent, RouterLink],
  templateUrl: './comparar.component.html',
  styleUrl: './comparar.component.scss',
})
export class CompararComponent implements OnDestroy {
  @ViewChild('newPointMap')
  set newPointMapElement(element: ElementRef<HTMLDivElement> | undefined) {
    if (!element) {
      this.newPointMap?.remove();
      this.newPointMap = undefined;
      this.newPointMarker = undefined;
      return;
    }

    this.newPointElement = element.nativeElement;
    this.initializeNewPointMap();
  }

  private readonly http = inject(HttpClient);
  private readonly compararService = inject(CompararService);
  private readonly subscriptions = new Subscription();
  private newPointElement?: HTMLDivElement;
  private newPointMap?: L.Map;
  private newPointMarker?: L.CircleMarker;
  private coverageGeoJson?: GeoJSON.GeoJsonObject;

  readonly puntos = signal<ConsultaPunto[]>([]);
  readonly panelSelector = signal<SelectorPanel>(null);
  readonly puntosFavoritos = signal<ConsultaPunto[]>([]);
  readonly loadingFavoritos = signal(false);
  readonly loadingFavoritoId = signal<string | null>(null);
  readonly favoritosError = signal('');
  readonly errorGeneral = signal('');
  readonly mapaError = signal('');
  readonly radioMetros = signal(500);
  readonly creandoPunto = signal(false);
  readonly puntoSeleccionado = signal<{ lat: number; lng: number } | null>(null);
  readonly radios = RADIOS_METROS;
  private loadingCoverage = false;

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.newPointMap?.remove();
  }

  openFavoritesPicker(): void {
    if (this.puntos().length >= MAX_PUNTOS) return;
    this.panelSelector.set('favoritos');
    this.favoritosError.set('');
    this.loadingFavoritos.set(true);
    this.subscriptions.add(
      this.compararService.getPuntosFavoritos().subscribe({
        next: (result) => {
          this.puntosFavoritos.set(result.data);
          this.loadingFavoritos.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.favoritosError.set(this.getErrorMessage(error));
          this.loadingFavoritos.set(false);
        },
      }),
    );
  }

  openNewPointMap(): void {
    if (this.puntos().length >= MAX_PUNTOS) return;
    this.panelSelector.set('nuevo');
    this.mapaError.set('');
    if (!this.coverageGeoJson) this.loadCoverage();
  }

  closeSelector(): void {
    this.panelSelector.set(null);
    this.errorGeneral.set('');
    this.puntoSeleccionado.set(null);
    this.newPointMarker?.remove();
    this.newPointMarker = undefined;
  }

  setRadio(radio: number): void {
    this.radioMetros.set(radio);
  }

  addFavoritePoint(point: ConsultaPunto): void {
    if (this.puntos().length >= MAX_PUNTOS || this.isPointSelected(point.id)) return;
    this.loadingFavoritoId.set(point.id);
    this.errorGeneral.set('');
    this.subscriptions.add(
      this.compararService.getConsulta(point.id).subscribe({
        next: (consulta) => {
          this.appendPoint(consulta);
          this.loadingFavoritoId.set(null);
          this.panelSelector.set(null);
        },
        error: (error: HttpErrorResponse) => {
          this.errorGeneral.set(this.getErrorMessage(error));
          this.loadingFavoritoId.set(null);
        },
      }),
    );
  }

  removePoint(id: string): void {
    if (this.puntos().length <= MIN_PUNTOS) return;
    this.puntos.update((points) => points.filter((point) => point.id !== id));
  }

  populationDifference(point: ConsultaPunto): number | null {
    return this.calculateDifference(
      point,
      (consulta) => consulta.resultado.perfilDemografico.poblacionEstimada,
    );
  }

  topGapDifference(point: ConsultaPunto): number | null {
    return this.calculateDifference(point, (consulta) => this.topGapScore(consulta));
  }

  topGapScore(point: ConsultaPunto): number | null {
    return point.resultado.brechas[0]?.score ?? null;
  }

  formatPopulation(value: number): string {
    return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 2 }).format(value);
  }

  formatCoverage(value: number): string {
    return new Intl.NumberFormat('es-EC', {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(value);
  }

  formatCoordinates(point: ConsultaPunto): string {
    return `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`;
  }

  formatDate(dateString: string): string {
    const timestamp = new Date(dateString).getTime();
    if (!Number.isFinite(timestamp)) return dateString;
    return new Intl.DateTimeFormat('es-EC', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(timestamp);
  }

  formatDifference(value: number): string {
    const sign = value > 0 ? '+' : '';
    return `${sign}${new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 }).format(value)}%`;
  }

  visibleBusinessCount(point: ConsultaPunto): number {
    return Math.min(point.resultado.negociosCercanos.length, 5);
  }

  isPointSelected(id: string): boolean {
    return this.puntos().some((point) => point.id === id);
  }

  onMapClick(event: L.LeafletMouseEvent): void {
    if (this.creandoPunto()) return;
    const { lat, lng } = event.latlng;
    this.puntoSeleccionado.set({ lat, lng });
    this.newPointMarker?.remove();
    this.newPointMarker = L.circleMarker(event.latlng, {
      radius: 7,
      color: '#FAF9F6',
      weight: 3,
      fillColor: '#14253B',
      fillOpacity: 1,
    }).addTo(this.newPointMap!);

    this.creandoPunto.set(true);
    this.errorGeneral.set('');
    this.subscriptions.add(
      this.compararService.crearConsulta(lat, lng, this.radioMetros()).subscribe({
        next: (consulta) => {
          this.appendPoint(consulta);
          this.creandoPunto.set(false);
          this.puntoSeleccionado.set(null);
          this.panelSelector.set(null);
        },
        error: (error: HttpErrorResponse) => {
          this.errorGeneral.set(this.getErrorMessage(error));
          this.creandoPunto.set(false);
        },
      }),
    );
  }

  private appendPoint(point: ConsultaPunto): void {
    if (this.puntos().length >= MAX_PUNTOS || this.isPointSelected(point.id)) return;
    this.puntos.update((points) => [...points, point]);
  }

  private loadCoverage(): void {
    if (this.loadingCoverage) return;
    this.loadingCoverage = true;
    this.subscriptions.add(
      this.http.get<GeoJSON.GeoJsonObject>('assets/data/area-estudio-el-cebollar.geojson').subscribe({
        next: (geoJson) => {
          this.loadingCoverage = false;
          if (!this.isPolygonGeoJson(geoJson)) {
            this.mapaError.set('El archivo del área de estudio no contiene un polígono válido.');
            return;
          }
          this.coverageGeoJson = geoJson;
          this.initializeNewPointMap();
        },
        error: () => {
          this.loadingCoverage = false;
          this.mapaError.set('No se pudo cargar el polígono del área de estudio.');
        },
      }),
    );
  }

  private initializeNewPointMap(): void {
    if (!this.newPointElement || !this.coverageGeoJson || this.newPointMap) return;
    this.newPointMap = L.map(this.newPointElement, { zoomControl: true })
      .setView([-2.8834, -79.0165], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.newPointMap);
    const coverage = L.geoJSON(this.coverageGeoJson, {
      style: {
        color: '#14253B',
        weight: 2,
        opacity: 0.9,
        fillColor: '#14253B',
        fillOpacity: 0.12,
      },
    }).addTo(this.newPointMap);
    this.newPointMap.fitBounds(coverage.getBounds(), { padding: [20, 20] });
    this.newPointMap.on('click', (event) => this.onMapClick(event));
  }

  private isPolygonGeoJson(geoJson: GeoJSON.GeoJsonObject): boolean {
    if (geoJson.type === 'Polygon') return true;
    if (geoJson.type !== 'FeatureCollection') return false;
    const features = (geoJson as GeoJSON.FeatureCollection).features;
    return Array.isArray(features) && features.some((feature) => feature.geometry?.type === 'Polygon');
  }

  private calculateDifference(
    point: ConsultaPunto,
    getValue: (consulta: ConsultaPunto) => number | null,
  ): number | null {
    const value = getValue(point);
    if (value === null) return null;

    const otherValues = this.puntos()
      .filter((other) => other.id !== point.id)
      .map(getValue)
      .filter((other): other is number => other !== null);
    if (otherValues.length === 0) return null;

    const average = otherValues.reduce((sum, other) => sum + other, 0) / otherValues.length;
    if (average === 0) return null;
    const difference = ((value - average) / average) * 100;
    return Math.abs(difference) > 25 ? difference : null;
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión para comparar puntos.';
    return error.message || 'No se pudo completar la operación.';
  }
}
