import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../assets/images/images.constants';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { SiteHeaderComponent } from '../shared/site-header.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [SiteHeaderComponent, SiteFooterComponent, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing implements AfterViewInit, OnDestroy {
  protected readonly images = IMAGES;
  readonly heroImageAvailable = signal(true);
  readonly censusImageAvailable = signal(true);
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
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          this.observer?.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((section) => this.observer?.observe(section));
  }

  ngOnDestroy(): void { this.observer?.disconnect(); }
}
