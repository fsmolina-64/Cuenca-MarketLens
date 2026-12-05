import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { DecimalPipe, Location } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Subscription, take } from 'rxjs';
import * as L from 'leaflet';
import { Negocio } from '../directorio/directorio.service';
import { BusinessDetailModalComponent } from '../shared/business-detail-modal.component';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import {
  ConsultaPunto,
  ConsultaPuntoService,
  NegocioCercano,
} from './consulta-punto.service';

type CapaBase = 'calle' | 'satelite';

@Component({
  selector: 'app-explorar',
  standalone: true,
  imports: [DecimalPipe, GeoportalHeaderComponent, BusinessDetailModalComponent],
  templateUrl: './explorar.component.html',
  styleUrl: './explorar.component.scss',
})
export class ExplorarComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapElement', { static: true }) private mapElement!: ElementRef<HTMLDivElement>;

  private readonly http = inject(HttpClient);
  private readonly consultaService = inject(ConsultaPuntoService);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly subscriptions = new Subscription();
  private map?: L.Map;
  private coverageLayer?: L.GeoJSON;
  private selectedMarker?: L.CircleMarker;
  private searchCircle?: L.Circle;
  private readonly businessLayer = L.layerGroup();
  private streetLayer?: L.TileLayer;
  private satelliteLayer?: L.TileLayer;
  private requestSubscription?: Subscription;
  private selectedPoint?: L.LatLng;

  readonly radioOptions = [250, 500, 1000];
  readonly activeRadio = signal(500);
  readonly capaBase = signal<CapaBase>('calle');
  readonly consulta = signal<ConsultaPunto | null>(null);
  readonly loading = signal(false);
  readonly hasResults = signal(false);
  readonly mapError = signal('');
  readonly requestError = signal('');
  readonly selectedBusinessId = signal<string | null>(null);

  ngAfterViewInit(): void {
    this.initializeMap();
    this.loadCoverage();
    const navigationState = this.location.getState() as { consulta?: ConsultaPunto } | null;
    const stateConsulta = navigationState?.consulta;
    const routePoint = this.route.snapshot.queryParamMap;
    const routeLat = Number(routePoint.get('lat'));
    const routeLng = Number(routePoint.get('lng'));
    if (
      stateConsulta
      && routePoint.has('lat')
      && routePoint.has('lng')
      && stateConsulta.lat === routeLat
      && stateConsulta.lng === routeLng
    ) {
      this.showConsulta(stateConsulta);
      return;
    }
    this.subscriptions.add(
      this.route.queryParamMap.pipe(take(1)).subscribe((params) => {
        const lat = Number(params.get('lat'));
        const lng = Number(params.get('lng'));
        if (params.has('lat') && params.has('lng') && Number.isFinite(lat) && Number.isFinite(lng)) {
          this.requestAtPoint(L.latLng(lat, lng));
        }
      }),
    );
  }

  ngOnDestroy(): void {
    this.requestSubscription?.unsubscribe();
    this.subscriptions.unsubscribe();
    this.map?.remove();
  }

  selectRadio(radioMetros: number): void {
    this.activeRadio.set(radioMetros);
    if (this.selectedPoint) {
      this.requestAtPoint(this.selectedPoint);
    }
  }

  closeBusinessDetail(): void {
    this.selectedBusinessId.set(null);
  }

  centerBusinessOnMap(business: Negocio): void {
    this.map?.setView([business.lat, business.lng], 18);
  }

  showConsulta(consulta: ConsultaPunto): void {
    this.requestSubscription?.unsubscribe();
    const point = L.latLng(consulta.lat, consulta.lng);
    this.selectedPoint = point;
    this.activeRadio.set(consulta.resultado.perfilDemografico.radioMetros);
    this.selectedMarker?.remove();
    this.selectedMarker = L.circleMarker(point, {
      radius: 7,
      color: '#FAF9F6',
      weight: 3,
      fillColor: '#14253B',
      fillOpacity: 1,
    }).addTo(this.map!);
    this.selectedMarker.bindTooltip(`${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`);
    this.consulta.set(consulta);
    this.hasResults.set(true);
    this.loading.set(false);
    this.requestError.set('');
    this.drawResults(consulta);
    this.map?.setView(point, 17);
  }

  toggleBaseLayer(): void {
    if (!this.map || !this.streetLayer || !this.satelliteLayer) return;

    if (this.capaBase() === 'calle') {
      this.map.removeLayer(this.streetLayer);
      this.satelliteLayer.addTo(this.map);
      this.capaBase.set('satelite');
    } else {
      this.map.removeLayer(this.satelliteLayer);
      this.streetLayer.addTo(this.map);
      this.capaBase.set('calle');
    }
  }

  formatPopulation(value: number): string {
    return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 0 }).format(value);
  }

  formatDistance(value: number): string {
    return new Intl.NumberFormat('es-EC', { maximumFractionDigits: 0 }).format(value);
  }

  formatCoverage(value: number): string {
    return new Intl.NumberFormat('es-EC', { style: 'percent', maximumFractionDigits: 1 }).format(value);
  }

  visibleBusinessCount(consulta: ConsultaPunto): number {
    return consulta.resultado.negociosCercanos.filter((negocio) => negocio.oculto !== true).length;
  }

  brechaWidth(score: number, brechas: ConsultaPunto['resultado']['brechas']): number {
    if (brechas.length <= 1) return 100;
    const scores = brechas.map((brecha) => brecha.score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    return max === min ? 100 : ((score - min) / (max - min)) * 100;
  }

  private initializeMap(): void {
    this.map = L.map(this.mapElement.nativeElement, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView([-2.8834, -79.0165], 15);

    this.streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);
    this.satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, attribution: 'Tiles &copy; Esri' },
    );
    this.businessLayer.addTo(this.map);
    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.requestAtPoint(event.latlng);
    });
  }

  private loadCoverage(): void {
    this.subscriptions.add(
      this.http.get<GeoJSON.GeoJsonObject>('assets/data/area-estudio-el-cebollar.geojson').subscribe({
        next: (geoJson) => {
          if (!this.map || !this.isPolygonGeoJson(geoJson)) {
            this.mapError.set('El archivo del área de estudio no contiene un polígono válido.');
            return;
          }
          this.coverageLayer = L.geoJSON(geoJson, {
            style: {
              color: '#14253B',
              weight: 2,
              opacity: 0.9,
              fillColor: '#14253B',
              fillOpacity: 0.12,
            },
          }).addTo(this.map);
          this.map.fitBounds(this.coverageLayer.getBounds(), { padding: [24, 24] });
          if (this.selectedPoint) this.map.setView(this.selectedPoint, 17);
        },
        error: () => {
          this.mapError.set('No se pudo cargar el polígono del área de estudio.');
        },
      }),
    );
  }

  private isPolygonGeoJson(geoJson: GeoJSON.GeoJsonObject): boolean {
    if (geoJson.type === 'Polygon') return true;
    if (geoJson.type !== 'FeatureCollection') return false;
    const features = (geoJson as GeoJSON.FeatureCollection).features;
    return Array.isArray(features) && features.some((feature) => feature.geometry?.type === 'Polygon');
  }

  private requestAtPoint(point: L.LatLng): void {
    this.selectedPoint = point;
    this.selectedMarker?.remove();
    this.selectedMarker = L.circleMarker(point, {
      radius: 7,
      color: '#FAF9F6',
      weight: 3,
      fillColor: '#14253B',
      fillOpacity: 1,
    }).addTo(this.map!);
    this.selectedMarker.bindTooltip(`${point.lat.toFixed(6)}, ${point.lng.toFixed(6)}`);
    this.requestSubscription?.unsubscribe();
    this.consulta.set(null);
    this.clearResults();
    this.searchCircle = L.circle(point, {
      radius: this.activeRadio(),
      color: '#14253B',
      weight: 1.5,
      fillColor: '#14253B',
      fillOpacity: 0.1,
    }).addTo(this.map!);
    this.loading.set(true);
    this.requestError.set('');

    this.requestSubscription = this.consultaService
      .consultar(point.lat, point.lng, this.activeRadio())
      .subscribe({
        next: (consulta) => {
          this.consulta.set(consulta);
          this.hasResults.set(true);
          this.loading.set(false);
          this.drawResults(consulta);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.requestError.set(this.getErrorMessage(error));
        },
      });
  }

  private drawResults(consulta: ConsultaPunto): void {
    if (!this.map || !this.selectedPoint) return;
    this.clearResults();
    this.searchCircle = L.circle(this.selectedPoint, {
      radius: this.activeRadio(),
      color: '#14253B',
      weight: 1.5,
      fillColor: '#14253B',
      fillOpacity: 0.1,
    }).addTo(this.map);

    consulta.resultado.negociosCercanos
      .filter((negocio) => negocio.oculto !== true)
      .forEach((negocio) => this.addBusinessMarker(negocio, this.selectedPoint!));
  }

  private addBusinessMarker(negocio: NegocioCercano, point: L.LatLng): void {
    const marker = L.circleMarker([negocio.lat, negocio.lng], {
      radius: 6,
      color: '#FAF9F6',
      weight: 2,
      fillColor: '#5B5F66',
      fillOpacity: 1,
    });
    const popup = document.createElement('div');
    popup.className = 'business-popup';
    this.appendPopupLine(popup, negocio.nombre, 'strong');
    this.appendPopupLine(popup, negocio.categoria.nombre);
    if (negocio.direccion) this.appendPopupLine(popup, negocio.direccion);
    this.appendPopupLine(popup, `Aproximadamente ${this.formatDistance(this.haversine(point, L.latLng(negocio.lat, negocio.lng)))} m`);
    marker.bindPopup(popup);
    marker.on('click', () => this.selectedBusinessId.set(negocio.id));
    marker.addTo(this.businessLayer);
  }

  private appendPopupLine(parent: HTMLElement, value: string, tag: 'p' | 'strong' = 'p'): void {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.append(element);
  }

  private clearResults(): void {
    this.searchCircle?.remove();
    this.searchCircle = undefined;
    this.businessLayer.clearLayers();
  }

  private haversine(from: L.LatLng, to: L.LatLng): number {
    const earthRadiusMetres = 6_371_000;
    const toRadians = (degrees: number) => degrees * Math.PI / 180;
    const latitudeDelta = toRadians(to.lat - from.lat);
    const longitudeDelta = toRadians(to.lng - from.lng);
    const value = Math.sin(latitudeDelta / 2) ** 2
      + Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat))
      * Math.sin(longitudeDelta / 2) ** 2;
    return earthRadiusMetres * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(' ');
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión para consultar el mapa.';
    return error.message || 'No se pudo completar la consulta.';
  }
}
