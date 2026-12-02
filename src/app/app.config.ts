import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth.interceptor';
import { correlationIdInterceptor } from './core/http/correlation-id.interceptor';
import { timeoutInterceptor } from './core/http/timeout.interceptor';
import { MockIdentityRepository } from './core/mocks/mock-identity.repository';
import { MockNotificationsRepository } from './core/mocks/mock-notifications.repository';
import { HttpNotificationsRepository } from './core/notifications/http-notifications.repository';
import { NOTIFICATIONS_REPOSITORY } from './core/notifications/notifications.repository';
import { HttpIdentityRepository } from './features/auth/data/http-identity.repository';
import { IDENTITY_REPOSITORY } from './features/auth/data/identity.repository';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        correlationIdInterceptor,
        timeoutInterceptor,
        authInterceptor,
      ]),
    ),
    {
      provide: IDENTITY_REPOSITORY,
      useClass: environment.useMocks
        ? MockIdentityRepository
        : HttpIdentityRepository,
    },
    {
      provide: NOTIFICATIONS_REPOSITORY,
      useClass: environment.useMocks
        ? MockNotificationsRepository
        : HttpNotificationsRepository,
    },
  ],
};
