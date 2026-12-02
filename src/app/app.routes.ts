import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth/auth.guard';
import { AppShellComponent } from './core/layout/app-shell.component';
import { StagePlaceholderPageComponent } from './core/layout/stage-placeholder.page';
import { LoginPageComponent } from './features/auth/login/login.page';
import { ProfilePageComponent } from './features/auth/profile/profile.page';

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
        component: StagePlaceholderPageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
        data: { title: 'Inicio del profesional' },
      },
      {
        path: 'professional/requests',
        component: StagePlaceholderPageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
        data: { title: 'Solicitudes enviadas' },
      },
      {
        path: 'professional/patients/:patientId/summary',
        component: StagePlaceholderPageComponent,
        canActivate: [roleGuard(['PROFESSIONAL'])],
        data: { title: 'Resumen del paciente' },
      },
      {
        path: 'admin/professionals',
        component: StagePlaceholderPageComponent,
        canActivate: [roleGuard(['ADMIN'])],
        data: { title: 'Personal de salud' },
      },
      {
        path: 'admin/emergency-reviews',
        component: StagePlaceholderPageComponent,
        canActivate: [roleGuard(['ADMIN'])],
        data: { title: 'Accesos de emergencia' },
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
