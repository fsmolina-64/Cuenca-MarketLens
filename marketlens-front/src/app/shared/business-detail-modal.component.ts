import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, HostListener, Input, OnDestroy, OnInit, Output, inject, signal } from '@angular/core';
import { map, Subscription } from 'rxjs';
import { ConsultaPunto, ConsultaPuntoService } from '../explorar/consulta-punto.service';
import { DirectorioService, Negocio } from '../directorio/directorio.service';
import { FavoritoNegocio, HistorialService } from '../historial/historial.service';
import { Resena, ResenasService } from './resenas.service';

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
  private readonly resenasService = inject(ResenasService);
  private readonly subscriptions = new Subscription();

  readonly stars = [1, 2, 3, 4, 5] as const;

  readonly business = signal<Negocio | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly isFavorite = signal(false);
  readonly favoriteReady = signal(false);
  readonly favoriteBusy = signal(false);
  readonly favoriteError = signal('');
  readonly analyzing = signal(false);
  readonly analysisError = signal('');
  readonly selectedPhotoIndex = signal(0);

  readonly resenas = signal<Resena[]>([]);
  readonly resenasTotal = signal(0);
  readonly resenasLoading = signal(true);
  readonly resenasError = signal('');
  readonly miResena = signal<Resena | null>(null);
  readonly rating = signal(0);
  readonly hoverRating = signal(0);
  readonly comentario = signal('');
  readonly reviewBusy = signal(false);
  readonly reviewError = signal('');
  readonly reviewMessage = signal('');

  ngOnInit(): void {
    this.loadBusinessDetail();

    this.subscriptions.add(this.historial.getFavoritos().subscribe({
      next: (favorites: FavoritoNegocio[]) => {
        this.isFavorite.set(favorites.some((favorite) => favorite.negocioId === this.businessId));
        this.favoriteReady.set(true);
      },
      error: () => {
        this.favoriteError.set('No se pudo consultar el estado de favoritos.');
      },
    }));

    this.loadResenas();
    this.loadMiResena();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private loadBusinessDetail(): void {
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
  }

  private loadResenas(): void {
    this.resenasLoading.set(true);
    this.resenasError.set('');
    this.subscriptions.add(this.resenasService.getResenas(this.businessId).subscribe({
      next: (result) => {
        this.resenas.set(result.data);
        this.resenasTotal.set(result.total);
        this.resenasLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.resenasLoading.set(false);
        this.resenasError.set(error.status === 404
          ? ''
          : 'No se pudieron cargar las reseñas de este negocio.');
      },
    }));
  }

  private loadMiResena(): void {
    this.subscriptions.add(this.resenasService.getMiResena(this.businessId).subscribe({
      next: (resena) => {
        this.miResena.set(resena);
        this.rating.set(resena.calificacion);
        this.comentario.set(resena.comentario ?? '');
      },
      error: (error: HttpErrorResponse) => {
        if (error.status !== 404) {
          this.reviewError.set('No se pudo cargar tu calificación anterior.');
        }
      },
    }));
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

  photos(): { id: string; url: string; orden: number }[] {
    return this.business()?.fotos ?? [];
  }

  selectedPhoto(): { id: string; url: string; orden: number } | null {
    const list = this.photos();
    if (!list.length) return null;
    const index = Math.min(Math.max(this.selectedPhotoIndex(), 0), list.length - 1);
    return list[index];
  }

  selectPhoto(index: number): void {
    const list = this.photos();
    if (index < 0 || index >= list.length) return;
    this.selectedPhotoIndex.set(index);
  }

  previousPhoto(): void {
    const list = this.photos();
    if (list.length < 2) return;
    const current = this.selectedPhotoIndex();
    this.selectedPhotoIndex.set(current <= 0 ? list.length - 1 : current - 1);
  }

  nextPhoto(): void {
    const list = this.photos();
    if (list.length < 2) return;
    const current = this.selectedPhotoIndex();
    this.selectedPhotoIndex.set(current >= list.length - 1 ? 0 : current + 1);
  }

  isStarFilled(star: number, value: number): boolean {
    return star <= value;
  }

  setRating(value: number): void {
    this.rating.set(value);
    this.reviewError.set('');
  }

  setHoverRating(value: number): void {
    this.hoverRating.set(value);
  }

  submitResena(): void {
    if (this.reviewBusy()) return;
    const calificacion = this.rating();
    if (!calificacion || calificacion < 1 || calificacion > 5) {
      this.reviewError.set('Selecciona entre 1 y 5 estrellas para calificar.');
      return;
    }
    const comentario = this.comentario().trim();
    this.reviewBusy.set(true);
    this.reviewError.set('');
    this.reviewMessage.set('');

    const mine = this.miResena();
    const request = mine
      ? this.resenasService.updateResena(mine.id, { calificacion, comentario: comentario || undefined })
      : this.resenasService.createResena({ negocioId: this.businessId, calificacion, comentario: comentario || undefined });

    this.subscriptions.add(request.subscribe({
      next: (resena) => {
        this.miResena.set(resena);
        this.reviewBusy.set(false);
        this.reviewMessage.set(mine ? 'Tu calificación se actualizó.' : 'Gracias por calificar este negocio.');
        this.loadResenas();
        this.loadBusinessDetail();
      },
      error: (error: HttpErrorResponse) => {
        this.reviewBusy.set(false);
        const message = error.error?.message;
        this.reviewError.set(Array.isArray(message)
          ? message.join(' ')
          : typeof message === 'string'
            ? message
            : error.status === 401
              ? 'Tu sesión no es válida. Inicia sesión para calificar.'
              : 'No se pudo guardar tu calificación.');
        this.loadMiResena();
      },
    }));
  }

  deleteMiResena(): void {
    const mine = this.miResena();
    if (!mine || this.reviewBusy()) return;
    this.reviewBusy.set(true);
    this.reviewError.set('');
    this.reviewMessage.set('');
    this.subscriptions.add(this.resenasService.deleteResena(mine.id).subscribe({
      next: () => {
        this.miResena.set(null);
        this.rating.set(0);
        this.comentario.set('');
        this.reviewBusy.set(false);
        this.reviewMessage.set('Tu calificación fue eliminada.');
        this.loadResenas();
        this.loadBusinessDetail();
      },
      error: (error: HttpErrorResponse) => {
        this.reviewBusy.set(false);
        this.reviewError.set(error.status === 401
          ? 'Tu sesión no es válida. Inicia sesión para eliminar tu calificación.'
          : 'No se pudo eliminar tu calificación.');
      },
    }));
  }

  onComentarioInput(event: Event): void {
    this.comentario.set((event.target as HTMLTextAreaElement).value);
  }

  initials(username: string | null | undefined): string {
    return username ? username.slice(0, 2).toLocaleUpperCase('es-EC') : '?';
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
