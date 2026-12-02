import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';
import { AppShellComponent } from './core/layout/app-shell.component';
import { LoginPageComponent } from './features/auth/login/login.page';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginPageComponent,
    canActivate: [guestGuard],
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/auth/profile/profile.page').then(
            (m) => m.ProfilePageComponent,
          ),
      },
      {
        path: 'professional/home',
        canActivate: [roleGuard(['PROFESSIONAL'])],
        loadComponent: () =>
          import('./features/professional/home/professional-home.page').then(
            (m) => m.ProfessionalHomePageComponent,
          ),
      },
      {
        path: 'professional/requests',
        canActivate: [roleGuard(['PROFESSIONAL'])],
        loadComponent: () =>
          import('./features/professional/access-requests/sent-requests.page').then(
            (m) => m.SentRequestsPageComponent,
          ),
      },
      {
        path: 'professional/patients/:patientId',
        canActivate: [roleGuard(['PROFESSIONAL'])],
        loadComponent: () =>
          import(
            './features/professional/patient/shell/patient-container.page'
          ).then((m) => m.PatientContainerPageComponent),
        children: [
          {
            path: 'summary',
            loadComponent: () =>
              import(
                './features/professional/patient/summary/patient-summary.page'
              ).then((m) => m.PatientSummaryPageComponent),
          },
          {
            path: 'history',
            loadComponent: () =>
              import(
                './features/professional/patient/history/patient-history.page'
              ).then((m) => m.PatientHistoryPageComponent),
          },
          {
            path: 'results',
            loadComponent: () =>
              import(
                './features/professional/patient/results/patient-results.page'
              ).then((m) => m.PatientResultsPageComponent),
          },
          {
            path: 'documents',
            loadComponent: () =>
              import(
                './features/professional/patient/documents/patient-documents.page'
              ).then((m) => m.PatientDocumentsPageComponent),
          },
          {
            path: 'alerts',
            loadComponent: () =>
              import(
                './features/professional/patient/alerts/patient-alerts.page'
              ).then((m) => m.PatientAlertsPageComponent),
          },
          {
            path: 'sources',
            loadComponent: () =>
              import(
                './features/professional/patient/sources/patient-sources.page'
              ).then((m) => m.PatientSourcesPageComponent),
          },
          { path: '', pathMatch: 'full', redirectTo: 'summary' },
        ],
      },
      {
        path: 'admin/professionals',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import(
            './features/admin/professionals/professionals-list.page'
          ).then((m) => m.ProfessionalsListPageComponent),
      },
      {
        path: 'admin/professionals/:accountId',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import(
            './features/admin/professionals/professional-detail.page'
          ).then((m) => m.ProfessionalDetailPageComponent),
      },
      {
        path: 'admin/emergency-reviews',
        canActivate: [roleGuard(['ADMIN'])],
        loadComponent: () =>
          import(
            './features/admin/emergency-reviews/emergency-reviews.page'
          ).then((m) => m.EmergencyReviewsPageComponent),
      },
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'profile',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
