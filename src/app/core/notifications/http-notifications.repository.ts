import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { PagedResult } from '../models/clinical.models';
import {
  AppNotification,
  NotificationsRepository,
  UnreadCountResponse,
} from './notifications.repository';

@Injectable()
export class HttpNotificationsRepository implements NotificationsRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getNotifications(
    unread?: boolean,
    page = 1,
    size = 20,
  ): Observable<PagedResult<AppNotification>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (unread !== undefined) {
      params = params.set('unread', String(unread));
    }
    return this.http.get<PagedResult<AppNotification>>(
      `${this.config.apiBaseUrl}/api/v1/notifications`,
      { params },
    );
  }

  getUnreadCount(): Observable<UnreadCountResponse> {
    return this.http.get<UnreadCountResponse>(
      `${this.config.apiBaseUrl}/api/v1/notifications/unread-count`,
    );
  }

  markAsRead(notificationId: string): Observable<void> {
    return this.http.post<void>(
      `${this.config.apiBaseUrl}/api/v1/notifications/${notificationId}/read`,
      {},
    );
  }
}
