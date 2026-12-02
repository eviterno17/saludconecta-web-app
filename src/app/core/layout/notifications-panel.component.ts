import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';
import { ScDateTimePipe } from '../../shared/pipes/sc-date-time.pipe';
import {
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
} from '../../shared/ui';
import { AuthStore } from '../auth/auth.store';
import { AppNotification } from '../notifications/notifications.repository';
import { NotificationsStore } from '../notifications/notifications.store';

@Component({
  selector: 'sc-notifications-panel',
  imports: [
    CommonModule,
    ScDateTimePipe,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    @if (open) {
      <div class="fixed inset-0 z-40 flex justify-end bg-ink/40">
        <div
          class="flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Notificaciones"
        >
          <header class="flex items-center justify-between border-b border-border px-5 py-4">
            <div class="flex items-center gap-2">
              <span class="material-symbols-rounded text-primary" aria-hidden="true"
                >notifications</span
              >
              <h2 class="text-base font-semibold text-ink">Notificaciones</h2>
              @if (store.unreadCount() > 0) {
                <span
                  class="sc-tabular rounded-full bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary"
                >
                  {{ store.unreadCount() }}
                </span>
              }
            </div>
            <button
              type="button"
              aria-label="Cerrar panel de notificaciones"
              (click)="closed.emit()"
              class="inline-flex h-9 w-9 items-center justify-center rounded-control text-text-muted hover:bg-background hover:text-ink"
            >
              <span class="material-symbols-rounded text-[20px]" aria-hidden="true"
                >close</span
              >
            </button>
          </header>

          <div class="flex-1 overflow-y-auto p-4">
            @if (store.loading()) {
              <sc-skeleton [rows]="3"></sc-skeleton>
            } @else if (store.error()) {
              <sc-error-state
                [message]="store.error()!"
                (retry)="store.load()"
              ></sc-error-state>
            } @else if (store.items().length === 0) {
              <sc-empty-state
                icon="notifications_none"
                title="Sin notificaciones"
                message="No tiene notificaciones registradas por el momento."
              ></sc-empty-state>
            } @else {
              <div class="flex flex-col gap-3">
                @for (item of store.items(); track item.notificationId) {
                  <div
                    class="rounded-card border p-3.5 transition-colors"
                    [ngClass]="cardClasses(item)"
                  >
                    <div class="flex items-center justify-between gap-2">
                      @if (item.type === 'EMERGENCY_ACCESS' || item.type === 'EMERGENCY_OVERUSE') {
                        <sc-status-chip status="EMERGENCY"></sc-status-chip>
                      } @else if (item.type === 'HIGH_PRIORITY_ALERT') {
                        <sc-status-chip status="HIGH"></sc-status-chip>
                      } @else if (!item.read) {
                        <sc-status-chip status="NEW"></sc-status-chip>
                      } @else {
                        <sc-status-chip
                          status="REVIEWED"
                          customLabel="Leída"
                        ></sc-status-chip>
                      }
                      <span class="text-xs text-text-muted">
                        {{ item.createdAt | scDateTime }}
                      </span>
                    </div>

                    <h3 class="mt-2 text-sm font-semibold text-ink">
                      {{ item.title }}
                    </h3>
                    <p class="mt-1 text-xs text-text-muted">
                      {{ item.message }}
                    </p>

                    <div class="mt-3 flex flex-wrap items-center gap-2">
                      @if (resolveDestination(item)) {
                        <button
                          type="button"
                          (click)="openDestination(item)"
                          class="rounded-control bg-primary-light px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/15"
                        >
                          Abrir destino
                        </button>
                      }
                      @if (!item.read) {
                        <button
                          type="button"
                          (click)="store.markAsRead(item.notificationId)"
                          class="rounded-control border border-border px-2.5 py-1 text-xs font-medium text-ink hover:bg-background"
                        >
                          Marcar como leída
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class NotificationsPanelComponent implements OnChanges {
  readonly store = inject(NotificationsStore);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['open'] && this.open) {
      void this.store.load();
    }
  }

  cardClasses(item: AppNotification): string {
    if (
      item.type === 'EMERGENCY_ACCESS' ||
      item.type === 'EMERGENCY_OVERUSE' ||
      item.type === 'HIGH_PRIORITY_ALERT'
    ) {
      return 'border-critical/40 bg-critical-bg/40';
    }
    return item.read
      ? 'border-border bg-surface'
      : 'border-primary/40 bg-primary-light/40';
  }

  resolveDestination(item: AppNotification): string | null {
    const role = this.authStore.role();
    const id = item.link?.id;
    const kind = item.link?.kind;
    if (role === 'ADMIN') {
      if (kind === 'EMERGENCY_ACCESS' || item.type === 'EMERGENCY_ACCESS') {
        return '/admin/emergency-reviews';
      }
      return '/admin/professionals';
    }
    if (role === 'PROFESSIONAL') {
      if (kind === 'PATIENT' && id) {
        return `/professional/patients/${id}/summary`;
      }
      if (kind === 'ALERT' && id) {
        return `/professional/patients/${id}/alerts`;
      }
      if (
        kind === 'ACCESS_REQUEST' ||
        item.type === 'CONSENT_GRANTED' ||
        item.type === 'CONSENT_DENIED'
      ) {
        return '/professional/requests';
      }
      return '/professional/home';
    }
    return null;
  }

  async openDestination(item: AppNotification): Promise<void> {
    if (!item.read) {
      await this.store.markAsRead(item.notificationId);
    }
    const route = this.resolveDestination(item);
    this.closed.emit();
    if (route) {
      await this.router.navigateByUrl(route);
    }
  }
}
