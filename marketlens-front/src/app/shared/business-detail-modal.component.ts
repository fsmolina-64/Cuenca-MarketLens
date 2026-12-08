import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, inject, signal } from '@angular/core';
import { map, Subscription } from 'rxjs';
import { ConsultaPunto, ConsultaPuntoService } from '../explorar/consulta-punto.service';
import { DirectorioService, Negocio } from '../directorio/directorio.service';
import { FavoritoNegocio, HistorialService } from '../historial/historial.service';

@Component({
  selector: 'app-business-detail-modal',
  standalone: true,
  templateUrl: './business-detail-modal.component.html',
  styleUrl: './business-detail-modal.component.scss',
})
export class BusinessDetailModalComponent implements OnInit, OnDestroy {
  @Input({ required: true }) businessId!: string;
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly viewOnMap = new EventEmitter<Negocio>();
  @Output() readonly analyzed = new EventEmitter<ConsultaPunto>();

  private readonly directorio = inject(DirectorioService);
  private readonly historial = inject(HistorialService);
  private readonly consultas = inject(ConsultaPuntoService);
  private readonly subscriptions = new Subscription();

  readonly business = signal<Negocio | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly isFavorite = signal(false);
  readonly favoriteReady = signal(false);
  readonly favoriteBusy = signal(false);
  readonly favoriteError = signal('');
  readonly analyzing = signal(false);
  readonly analysisError = signal('');

  ngOnInit(): void {
    this.subscriptions.add(this.directorio.getNegocio(this.businessId).subscribe({
      next: (business) => {
        this.business.set(business);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadError.set(error.status === 404
          ? 'No se encontró el negocio o no está disponible.'
          : error.status === 401
            ? 'Tu sesión no es válida. Inicia sesión para ver el detalle.'
            : 'No se pudo cargar el detalle del negocio.');
        this.loading.set(false);
      },
    }));

    this.subscriptions.add(this.historial.getFavoritos().subscribe({
      next: (favorites: FavoritoNegocio[]) => {
        this.isFavorite.set(favorites.some((favorite) => favorite.negocioId === this.businessId));
        this.favoriteReady.set(true);
      },
      error: () => {
        this.favoriteError.set('No se pudo consultar el estado de favoritos.');
      },
    }));
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  close(): void {
    this.closed.emit();
  }

  toggleFavorite(): void {
    const business = this.business();
    if (!business || !this.favoriteReady() || this.favoriteBusy()) return;

    const previous = this.isFavorite();
    this.isFavorite.set(!previous);
    this.favoriteBusy.set(true);
    this.favoriteError.set('');
    const request = previous
      ? this.historial.deleteFavorito(business.id).pipe(map(() => undefined))
      : this.historial.createFavorito(business.id).pipe(map(() => undefined));

    this.subscriptions.add(request.subscribe({
      next: () => this.favoriteBusy.set(false),
      error: (error: HttpErrorResponse) => {
        this.isFavorite.set(previous);
        this.favoriteBusy.set(false);
        this.favoriteError.set(error.status === 401
          ? 'Tu sesión no es válida. Inicia sesión para cambiar favoritos.'
          : 'No se pudo actualizar el favorito.');
      },
    }));
  }

  viewInMap(): void {
    const business = this.business();
    if (!business) return;
    this.viewOnMap.emit(business);
    this.close();
  }

  analyzeInfluence(): void {
    const business = this.business();
    if (!business || this.analyzing()) return;
    this.analyzing.set(true);
    this.analysisError.set('');
    this.subscriptions.add(this.consultas.consultar(business.lat, business.lng, 500).subscribe({
      next: (result) => {
        this.analyzing.set(false);
        this.analyzed.emit(result);
        this.close();
      },
      error: (error: HttpErrorResponse) => {
        this.analyzing.set(false);
        const message = error.error?.message;
        this.analysisError.set(Array.isArray(message)
          ? message.join(' ')
          : typeof message === 'string'
            ? message
            : 'No se pudo analizar el área de influencia.');
      },
    }));
  }

  categoryKind(business: Negocio): string {
    return business.categoria.tipo === 'COMERCIO' ? 'Comercio' : 'Servicio';
  }

  sourceLabel(source: string): string {
    return source === 'OSM' ? 'OpenStreetMap' : 'Verificado en campo';
  }

  shortLink(url: string): string {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  coordinates(business: Negocio): string {
    return `${business.lat.toFixed(5)}, ${business.lng.toFixed(5)}`;
  }
}
