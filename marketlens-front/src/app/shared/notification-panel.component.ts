import { Component, EventEmitter, OnDestroy, Output, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subscription, catchError, finalize, forkJoin, map, of } from 'rxjs';
import { Notificacion, NotificacionesService } from './notificaciones.service';

type NotificationTab = 'all' | 'unread';

@Component({
  selector: 'app-notification-panel',
  standalone: true,
  templateUrl: './notification-panel.component.html',
  styleUrl: './notification-panel.component.scss',
})
export class NotificationPanelComponent implements OnDestroy {
  @Output() readonly closed = new EventEmitter<void>();
  @Output() readonly openBusiness = new EventEmitter<string>();

  private readonly notificationsService = inject(NotificacionesService);
  private readonly subscriptions = new Subscription();

  readonly activeTab = signal<NotificationTab>('all');
  readonly bulkBusy = signal(false);
  readonly notifications = toSignal(this.notificationsService.notificaciones$, { initialValue: [] });
  readonly unreadCount = toSignal(this.notificationsService.noLeidasCount$, { initialValue: 0 });
  readonly loading = toSignal(this.notificationsService.loading$, { initialValue: false });
  readonly loaded = toSignal(this.notificationsService.loaded$, { initialValue: false });
  readonly error = toSignal(this.notificationsService.error$, { initialValue: null });
  readonly visibleNotifications = computed(() => {
    const items = this.notifications();
    return this.activeTab() === 'unread' ? items.filter((item) => !item.leido) : items;
  });
  readonly hasUnreadVisible = computed(() => this.visibleNotifications().some((item) => !item.leido));

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  selectTab(tab: NotificationTab): void {
    this.activeTab.set(tab);
  }

  markAllVisibleRead(): void {
    if (this.bulkBusy()) return;
    const unreadItems = this.visibleNotifications().filter((item) => !item.leido);
    if (!unreadItems.length) return;

    this.bulkBusy.set(true);
    const requests: Observable<boolean>[] = unreadItems.map((item) =>
      this.notificationsService.markAsRead(item.id).pipe(
        map(() => true),
        catchError(() => of(false)),
      ),
    );
    this.subscriptions.add(forkJoin(requests).pipe(
      finalize(() => this.bulkBusy.set(false)),
    ).subscribe());
  }

  activateNotification(notification: Notificacion): void {
    const openBusiness = () => {
      if (!notification.negocioId) return;
      this.closed.emit();
      this.openBusiness.emit(notification.negocioId);
    };

    if (!notification.leido) {
      this.subscriptions.add(this.notificationsService.markAsRead(notification.id).subscribe({
        next: openBusiness,
        error: openBusiness,
      }));
      return;
    }
    openBusiness();
  }

  formatRelativeTime(dateValue: string): string {
    const timestamp = new Date(dateValue).getTime();
    if (!Number.isFinite(timestamp)) return 'fecha no válida';

    const elapsed = Date.now() - timestamp;
    const future = elapsed < 0;
    const seconds = Math.floor(Math.abs(elapsed) / 1000);
    const prefix = future ? 'en ' : 'hace ';
    if (seconds < 60) return future ? 'en menos de 1m' : 'hace menos de 1m';
    if (seconds < 3600) return `${prefix}${Math.floor(seconds / 60)}m`;
    if (seconds < 86400) return `${prefix}${Math.floor(seconds / 3600)}h`;
    return `${prefix}${Math.floor(seconds / 86400)}d`;
  }
}
