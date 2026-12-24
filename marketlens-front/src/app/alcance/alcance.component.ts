import { AfterViewInit, Component, OnDestroy, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { SiteHeaderComponent } from '../shared/site-header.component';

@Component({
  selector: 'app-alcance',
  standalone: true,
  imports: [SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './alcance.component.html',
  styleUrl: './alcance.component.scss',
})
export class AlcanceComponent implements AfterViewInit, OnDestroy {
  readonly limpio = inject(AuthService).estaAutenticado();
  readonly phases = [
    {
      number: '01',
      name: 'Fase 1 — Urbanización El Cebollar',
      status: 'Disponible hoy',
      available: true,
      description: 'Urbanización El Cebollar: levantamiento propio en campo, validado y con la cobertura de datos más alta posible.',
    },
    {
      number: '02',
      name: 'Fase 2 — Zonas aledañas',
      status: 'Visión futura',
      available: false,
      description: 'Zonas aledañas a El Cebollar: consultables con datos de OpenStreetMap y del Censo INEC, pero con menor precisión. El geoportal lo indicará siempre con un aviso visible al usuario.',
    },
    {
      number: '03',
      name: 'Fase 3 — Sectores de Cuenca',
      status: 'Visión futura',
      available: false,
      description: 'Expansión gradual hacia los principales sectores de Cuenca, a medida que se complete el levantamiento de campo en cada zona.',
    },
  ] as const;

  private observer?: IntersectionObserver;

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        this.observer?.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    document.querySelectorAll('.scope-reveal').forEach((element) => this.observer?.observe(element));
  }

  ngOnDestroy(): void { this.observer?.disconnect(); }
}
