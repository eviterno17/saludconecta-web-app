import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { PagedResult } from '../models/clinical.models';
import {
  AppNotification,
  NotificationsRepository,
  UnreadCountResponse,
} from '../notifications/notifications.repository';

@Injectable()
export class MockNotificationsRepository implements NotificationsRepository {
  private items: AppNotification[] = [
    {
      notificationId: 'n-web-1',
      type: 'CONSENT_GRANTED',
      title: 'Consentimiento otorgado',
      message:
        'Rosa Huamán autorizó su solicitud de consulta en C.S. Santa Rosa por 72 horas.',
      createdAt: '2026-12-01T14:20:00Z',
      read: false,
      link: { kind: 'PATIENT', id: '22222222-0000-0000-0000-000000000001' },
    },
    {
      notificationId: 'n-web-2',
      type: 'HIGH_PRIORITY_ALERT',
      title: 'Alerta crítica generada',
      message:
        'Se detectó un resultado crítico de glucosa (420 mg/dL) para Rosa Huamán.',
      createdAt: '2026-12-01T12:10:00Z',
      read: false,
      link: { kind: 'ALERT', id: '22222222-0000-0000-0000-000000000001' },
    },
    {
      notificationId: 'n-web-3',
      type: 'EMERGENCY_ACCESS',
      title: 'Acceso de emergencia pendiente de revisión',
      message:
        'Se registró un acceso de emergencia sobre Jorge Quispe en Hospital Regional.',
      createdAt: '2026-11-30T19:00:00Z',
      read: true,
      link: { kind: 'EMERGENCY_ACCESS', id: 'ea-001' },
    },
  ];

  getNotifications(
    unread?: boolean,
    page = 1,
    size = 20,
  ): Observable<PagedResult<AppNotification>> {
    const filtered = this.items.filter(
      (n) => unread === undefined || n.read !== unread,
    );
    const offset = Math.max(0, (page - 1) * size);
    return of({
      items: filtered.slice(offset, offset + size),
      page,
      size,
      total: filtered.length,
    });
  }

  getUnreadCount(): Observable<UnreadCountResponse> {
    return of({
      unread: this.items.filter((n) => !n.read).length,
    });
  }

  markAsRead(notificationId: string): Observable<void> {
    this.items = this.items.map((n) =>
      n.notificationId === notificationId ? { ...n, read: true } : n,
    );
    return of(void 0);
  }
}
