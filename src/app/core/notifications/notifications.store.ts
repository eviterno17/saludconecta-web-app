import { Injectable, NgZone, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../http/api-error';
import {
  AppNotification,
  NOTIFICATIONS_REPOSITORY,
} from './notifications.repository';

@Injectable({ providedIn: 'root' })
export class NotificationsStore {
  private readonly repo = inject(NOTIFICATIONS_REPOSITORY);
  private readonly zone = inject(NgZone);

  private readonly itemsSignal = signal<AppNotification[]>([]);
  private readonly unreadCountSignal = signal<number>(0);
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private pollingHandle: ReturnType<typeof setInterval> | null = null;

  readonly items = this.itemsSignal.asReadonly();
  readonly unreadCount = this.unreadCountSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  startPolling(intervalMs = 30000): void {
    this.stopPolling();
    void this.refreshUnreadCount();
    this.zone.runOutsideAngular(() => {
      this.pollingHandle = setInterval(() => {
        this.zone.run(() => {
          void this.refreshUnreadCount();
        });
      }, intervalMs);
    });
  }

  stopPolling(): void {
    if (this.pollingHandle) {
      clearInterval(this.pollingHandle);
      this.pollingHandle = null;
    }
  }

  clear(): void {
    this.stopPolling();
    this.itemsSignal.set([]);
    this.unreadCountSignal.set(0);
    this.errorSignal.set(null);
  }

  async refreshUnreadCount(): Promise<void> {
    try {
      const res = await firstValueFrom(this.repo.getUnreadCount());
      this.unreadCountSignal.set(res.unread);
    } catch {
      void 0;
    }
  }

  async load(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const [page, countRes] = await Promise.all([
        firstValueFrom(this.repo.getNotifications(undefined, 1, 30)),
        firstValueFrom(this.repo.getUnreadCount()),
      ]);
      this.itemsSignal.set(page.items);
      this.unreadCountSignal.set(countRes.unread);
    } catch (error) {
      this.errorSignal.set(parseApiError(error).message);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    const existing = this.itemsSignal().find(
      (item) => item.notificationId === notificationId,
    );
    try {
      await firstValueFrom(this.repo.markAsRead(notificationId));
      this.itemsSignal.update((current) =>
        current.map((item) =>
          item.notificationId === notificationId
            ? { ...item, read: true }
            : item,
        ),
      );
      if (existing && !existing.read) {
        this.unreadCountSignal.update((count) => Math.max(0, count - 1));
      }
    } catch {
      void 0;
    }
  }
}
