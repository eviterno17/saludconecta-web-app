import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface AppConfig {
  apiBaseUrl: string;
  useMocks: boolean;
  timeoutMs: number;
}

export function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    apiBaseUrl: normalizeBaseUrl(environment.apiBaseUrl),
    useMocks: environment.useMocks,
    timeoutMs: environment.timeoutMs,
  }),
});
