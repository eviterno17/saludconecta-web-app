import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/http/auth.interceptor';
import { correlationIdInterceptor } from './core/http/correlation-id.interceptor';
import { timeoutInterceptor } from './core/http/timeout.interceptor';
import { MockAdminRepository } from './core/mocks/mock-admin.repository';
import { MockAlertsRepository } from './core/mocks/mock-alerts.repository';
import { MockClinicalConsultationRepository } from './core/mocks/mock-clinical-consultation.repository';
import { MockConsentProfessionalRepository } from './core/mocks/mock-consent-professional.repository';
import { MockIdentityRepository } from './core/mocks/mock-identity.repository';
import { MockIntegrationRepository } from './core/mocks/mock-integration.repository';
import { MockNotificationsRepository } from './core/mocks/mock-notifications.repository';
import { HttpNotificationsRepository } from './core/notifications/http-notifications.repository';
import { NOTIFICATIONS_REPOSITORY } from './core/notifications/notifications.repository';
import { ADMIN_REPOSITORY } from './features/admin/data/admin.repository';
import { HttpAdminRepository } from './features/admin/data/http-admin.repository';
import { HttpIdentityRepository } from './features/auth/data/http-identity.repository';
import { IDENTITY_REPOSITORY } from './features/auth/data/identity.repository';
import { CONSENT_PROFESSIONAL_REPOSITORY } from './features/professional/access-requests/data/consent-professional.repository';
import { HttpConsentProfessionalRepository } from './features/professional/access-requests/data/http-consent-professional.repository';
import { ALERTS_REPOSITORY } from './features/professional/patient/alerts/data/alerts.repository';
import { HttpAlertsRepository } from './features/professional/patient/alerts/data/http-alerts.repository';
import { CLINICAL_CONSULTATION_REPOSITORY } from './features/professional/patient/data/clinical-consultation.repository';
import { HttpClinicalConsultationRepository } from './features/professional/patient/data/http-clinical-consultation.repository';
import { HttpIntegrationRepository } from './features/professional/patient/sources/data/http-integration.repository';
import { INTEGRATION_REPOSITORY } from './features/professional/patient/sources/data/integration.repository';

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
    {
      provide: CLINICAL_CONSULTATION_REPOSITORY,
      useClass: environment.useMocks
        ? MockClinicalConsultationRepository
        : HttpClinicalConsultationRepository,
    },
    {
      provide: ALERTS_REPOSITORY,
      useClass: environment.useMocks
        ? MockAlertsRepository
        : HttpAlertsRepository,
    },
    {
      provide: CONSENT_PROFESSIONAL_REPOSITORY,
      useClass: environment.useMocks
        ? MockConsentProfessionalRepository
        : HttpConsentProfessionalRepository,
    },
    {
      provide: INTEGRATION_REPOSITORY,
      useClass: environment.useMocks
        ? MockIntegrationRepository
        : HttpIntegrationRepository,
    },
    {
      provide: ADMIN_REPOSITORY,
      useClass: environment.useMocks
        ? MockAdminRepository
        : HttpAdminRepository,
    },
  ],
};
