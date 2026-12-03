import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { SiteHeaderComponent } from '../shared/site-header.component';

type MemberId = 'felipe' | 'jonnathan';

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './contacto.component.html',
  styleUrl: './contacto.component.scss',
})
export class ContactoComponent implements AfterViewInit, OnDestroy {
  readonly members = [
    {
      id: 'felipe',
      name: 'Felipe Sebastián Molina Barros',
      email: 'fsmolina@sudamericano.edu.ec',
      phone: '0984706063',
      phoneLink: '+593984706063',
      role: 'Desarrollo del geoportal',
      image: '/assets/equipo/felipe-molina.jpg',
    },
    {
      id: 'jonnathan',
      name: 'Jonnathan Esteban Villa',
      email: 'Tediban51@gmail.com',
      phone: '0939871505',
      phoneLink: '+593939871505',
      role: 'Metodología y artículo IEEE',
      image: '/assets/equipo/jonnathan-villa.jpg',
    },
  ] as const;

  readonly photoVisible = signal<Record<MemberId, boolean>>({ felipe: true, jonnathan: true });
  readonly qrVisible = signal(true);
  private observer?: IntersectionObserver;

  readonly faqs = [
    {
      question: '¿Qué es Cuenca MarketLens?',
      answer: 'Es un geoportal de investigación que identifica brechas de oferta comercial según el perfil demográfico de un punto y su entorno.',
    },
    {
      question: '¿En qué zonas funciona actualmente?',
      answer: 'El estudio se limita a la Urbanización El Cebollar y su entorno inmediato en Cuenca. Actualmente no cubre toda la ciudad.',
    },
    {
      question: '¿El geoportal tiene costo?',
      answer: 'No. Es un proyecto académico y no ofrece planes de pago ni un modelo comercial de suscripción.',
    },
    {
      question: '¿Cómo registro mi negocio en el geoportal?',
      answer: 'El registro público de negocios está en desarrollo. Por ahora, la creación de registros está restringida a administradores.',
    },
    {
      question: '¿Cómo contacto al equipo?',
      answer: 'Puedes escribir o llamar a los integrantes del equipo usando los datos de contacto de esta página.',
    },
  ];

  ngAfterViewInit(): void {
    if (typeof IntersectionObserver === 'undefined') return;
    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        this.observer?.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    document.querySelectorAll('.contact-reveal').forEach((element) => this.observer?.observe(element));
  }

  ngOnDestroy(): void { this.observer?.disconnect(); }

  hidePhoto(id: MemberId): void {
    this.photoVisible.update((state) => ({ ...state, [id]: false }));
  }
}
