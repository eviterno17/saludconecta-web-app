import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResult } from '../models/clinical.models';

export type WebNotificationType =
  | 'ACCESS_REQUESTED'
  | 'CONSENT_GRANTED'
  | 'CONSENT_DENIED'
  | 'CONSENT_REVOKED'
  | 'EMERGENCY_ACCESS'
  | 'EMERGENCY_OVERUSE'
  | 'HIGH_PRIORITY_ALERT';

export interface NotificationLink {
  kind?: string | null;
  id?: string | null;
}

export interface AppNotification {
  notificationId: string;
  type: WebNotificationType;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  link?: NotificationLink | null;
}

export interface UnreadCountResponse {
  unread: number;
}

export interface NotificationsRepository {
  getNotifications(
    unread?: boolean,
    page?: number,
    size?: number,
  ): Observable<PagedResult<AppNotification>>;
  getUnreadCount(): Observable<UnreadCountResponse>;
  markAsRead(notificationId: string): Observable<void>;
}

export const NOTIFICATIONS_REPOSITORY =
  new InjectionToken<NotificationsRepository>('NOTIFICATIONS_REPOSITORY');
