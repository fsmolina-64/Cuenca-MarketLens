import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ConsultaPunto } from '../explorar/consulta-punto.service';
import { BusinessDetailModalComponent } from '../shared/business-detail-modal.component';
import { GeoportalHeaderComponent } from '../shared/geoportal-header.component';
import {
  CategoriaNegocio,
  DirectorioService,
  FuenteNegocio,
  Negocio,
  NegociosQuery,
} from './directorio.service';

interface PosicionUsuario {
  lat: number;
  lng: number;
}

const RADIO_CERCANIA_METROS = 3000;
const LIMITE_POR_PAGINA = 12;

@Component({
  selector: 'app-directorio',
  standalone: true,
  imports: [GeoportalHeaderComponent, BusinessDetailModalComponent],
  templateUrl: './directorio.component.html',
  styleUrl: './directorio.component.scss',
})
export class DirectorioComponent implements OnInit, OnDestroy {
  private readonly directorioService = inject(DirectorioService);
  private readonly router = inject(Router);
  private readonly subscriptions = new Subscription();
  private businessRequest?: Subscription;

  readonly categories = signal<CategoriaNegocio[]>([]);
  readonly businesses = signal<Negocio[]>([]);
  readonly selectedCategoryId = signal<string | null>(null);
  readonly selectedSource = signal<FuenteNegocio | null>(null);
  readonly proximityActive = signal(false);
  readonly locating = signal(false);
  readonly userPosition = signal<PosicionUsuario | null>(null);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly loadingCategories = signal(false);
  readonly hasLoadedBusinesses = signal(false);
  readonly errorMessage = signal('');
  readonly categoryError = signal('');
  readonly selectedBusinessId = signal<string | null>(null);
  readonly limit = LIMITE_POR_PAGINA;
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.limit)));
  readonly visiblePages = computed(() => {
    const lastPage = this.totalPages();
    const start = Math.min(Math.max(1, this.page() - 1), Math.max(1, lastPage - 2));
    const end = Math.min(lastPage, start + 2);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  });

  ngOnInit(): void {
    this.loadCategories();
    this.loadBusinesses();
  }

  ngOnDestroy(): void {
    this.businessRequest?.unsubscribe();
    this.subscriptions.unsubscribe();
  }

  selectCategory(categoryId: string | null): void {
    if (this.selectedCategoryId() === categoryId) return;
    this.selectedCategoryId.set(categoryId);
    this.loadFirstPage();
  }

  selectSource(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.selectedSource.set(value === 'OSM' || value === 'LEVANTAMIENTO' ? value : null);
    this.loadFirstPage();
  }

  toggleProximity(): void {
    if (this.proximityActive()) {
      this.resetProximity();
      this.loadFirstPage();
      return;
    }

    if (!navigator.geolocation) {
      this.resetProximity();
      this.loadFirstPage();
      return;
    }

    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.userPosition.set({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        this.proximityActive.set(true);
        this.locating.set(false);
        this.loadFirstPage();
      },
      () => {
        this.resetProximity();
        this.loadFirstPage();
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadBusinesses();
  }

  getDistanceLabel(business: Negocio): string {
    const position = this.userPosition();
    if (!position) return '';
    const metres = this.haversine(position, { lat: business.lat, lng: business.lng });
    if (metres >= 1000) {
      return `${new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 }).format(metres / 1000)} km`;
    }
    return `${new Intl.NumberFormat('es-EC', { maximumFractionDigits: 0 }).format(metres)} m`;
  }

  openBusiness(business: Negocio): void {
    this.selectedBusinessId.set(business.id);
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

  private loadCategories(): void {
    this.loadingCategories.set(true);
    this.subscriptions.add(
      this.directorioService.getCategorias().subscribe({
        next: (categories) => {
          this.categories.set(categories);
          this.loadingCategories.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.categoryError.set(this.getErrorMessage(error));
          this.loadingCategories.set(false);
        },
      }),
    );
  }

  private loadFirstPage(): void {
    this.page.set(1);
    this.loadBusinesses();
  }

  private loadBusinesses(): void {
    this.businessRequest?.unsubscribe();
    this.loading.set(true);
    this.hasLoadedBusinesses.set(false);
    this.errorMessage.set('');
    const position = this.proximityActive() ? this.userPosition() : null;
    const categoryId = this.selectedCategoryId();
    const source = this.selectedSource();
    const query: NegociosQuery = {
      page: this.page(),
      limit: this.limit,
      ...(categoryId ? { categoriaId: categoryId } : {}),
      ...(source ? { fuente: source } : {}),
      ...(position
        ? { lat: position.lat, lng: position.lng, radioMetros: RADIO_CERCANIA_METROS }
        : {}),
    };

    this.businessRequest = this.directorioService.getNegocios(query).subscribe({
      next: (result) => {
        this.businesses.set(result.data);
        this.total.set(result.total);
        this.page.set(result.page);
        this.loading.set(false);
        this.hasLoadedBusinesses.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this.businesses.set([]);
        this.total.set(0);
        this.loading.set(false);
        this.errorMessage.set(this.getErrorMessage(error));
      },
    });
  }

  private resetProximity(): void {
    this.proximityActive.set(false);
    this.userPosition.set(null);
    this.locating.set(false);
  }

  private haversine(from: PosicionUsuario, to: PosicionUsuario): number {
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
    if (error.status === 401) return 'Tu sesión no es válida. Inicia sesión para ver el directorio.';
    return error.message || 'No se pudieron cargar los datos del directorio.';
  }
}
