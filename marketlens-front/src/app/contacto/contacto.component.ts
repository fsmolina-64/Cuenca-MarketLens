import { AfterViewInit, Component, OnDestroy, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { SiteHeaderComponent } from '../shared/site-header.component';

type MemberId = 'felipe' | 'jonnathan';
type SocialQrId = 'tiktok' | 'instagram' | 'facebook';

@Component({
  selector: 'app-contacto',
  standalone: true,
  imports: [SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './contacto.component.html',
  styleUrl: './contacto.component.scss',
})
export class ContactoComponent implements AfterViewInit, OnDestroy {
  readonly limpio = inject(AuthService).estaAutenticado();
  readonly members = [
    {
      id: 'felipe',
      name: 'Felipe Sebastián Molina Barros',
      email: 'fsmolina@sudamericano.edu.ec',
      phone: '0984706063',
      phoneLink: '+593984706063',
      role: 'Desarrollo del geoportal',
      image: 'assets/images/fm.jpeg',
    },
    {
      id: 'jonnathan',
      name: 'Jonnathan Esteban Villa',
      email: 'Tediban51@gmail.com',
      phone: '0939871505',
      phoneLink: '+593939871505',
      role: 'Metodología y artículo IEEE',
      image: 'assets/images/jv.jpeg',
    },
  ] as const;

  readonly photoVisible = signal<Record<MemberId, boolean>>({ felipe: true, jonnathan: true });
  readonly qrChannels = [
    { id: 'tiktok', name: 'TikTok', image: '/assets/images/TT.png' },
    { id: 'instagram', name: 'Instagram', image: '/assets/images/IG.jpeg' },
    { id: 'facebook', name: 'Facebook', image: '/assets/images/FB.jpeg' },
  ] as const;
  readonly qrAvailable = signal<Record<SocialQrId, boolean>>({ tiktok: true, instagram: true, facebook: true });
  private observer?: IntersectionObserver;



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

  hideQr(id: SocialQrId): void {
    this.qrAvailable.update((state) => ({ ...state, [id]: false }));
  }
}
