import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';
import { AppShellComponent } from './core/layout/app-shell.component';
import { EmergencyReviewsPageComponent } from './features/admin/emergency-reviews/emergency-reviews.page';
import { ProfessionalDetailPageComponent } from './features/admin/professionals/professional-detail.page';
import { ProfessionalsListPageComponent } from './features/admin/professionals/professionals-list.page';
import { LoginPageComponent } from './features/auth/login/login.page';
import { ProfilePageComponent } from './features/auth/profile/profile.page';
import { SentRequestsPageComponent } from './features/professional/access-requests/sent-requests.page';
import { ProfessionalHomePageComponent } from './features/professional/home/professional-home.page';
import { PatientAlertsPageComponent } from './features/professional/patient/alerts/patient-alerts.page';
import { PatientDocumentsPageComponent } from './features/professional/patient/documents/patient-documents.page';
import { PatientHistoryPageComponent } from './features/professional/patient/history/patient-history.page';
import { PatientResultsPageComponent } from './features/professional/patient/results/patient-results.page';
import { PatientContainerPageComponent } from './features/professional/patient/shell/patient-container.page';
import { PatientSourcesPageComponent } from './features/professional/patient/sources/patient-sources.page';
import { PatientSummaryPageComponent } from './features/professional/patient/summary/patient-summary.page';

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
        component: ProfilePageComponent,
      },
      {
        path: 'professional/home',
        component: ProfessionalHomePageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
      },
      {
        path: 'professional/requests',
        component: SentRequestsPageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
      },
      {
        path: 'professional/patients/:patientId',
        component: PatientContainerPageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
        children: [
          { path: 'summary', component: PatientSummaryPageComponent },
          { path: 'history', component: PatientHistoryPageComponent },
          { path: 'results', component: PatientResultsPageComponent },
          { path: 'documents', component: PatientDocumentsPageComponent },
          { path: 'alerts', component: PatientAlertsPageComponent },
          { path: 'sources', component: PatientSourcesPageComponent },
          { path: '', pathMatch: 'full', redirectTo: 'summary' },
        ],
      },
      {
        path: 'admin/professionals',
        component: ProfessionalsListPageComponent,
        canActivate: [roleGuard(['ADMIN'])],
      },
      {
        path: 'admin/professionals/:accountId',
        component: ProfessionalDetailPageComponent,
        canActivate: [roleGuard(['ADMIN'])],
      },
      {
        path: 'admin/emergency-reviews',
        component: EmergencyReviewsPageComponent,
        canActivate: [roleGuard(['ADMIN'])],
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
