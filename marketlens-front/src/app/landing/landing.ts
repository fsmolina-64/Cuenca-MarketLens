import { AfterViewInit, Component, OnDestroy, signal } from '@angular/core';
import { IMAGES } from '../../assets/images/images.constants';

@Component({
  selector: 'app-landing',
  standalone: true,
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing implements AfterViewInit, OnDestroy {
  protected readonly images = IMAGES;
  protected readonly menuOpen = signal(false);
  private observer?: IntersectionObserver;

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
  protected closeMenu(): void { this.menuOpen.set(false); }
}
