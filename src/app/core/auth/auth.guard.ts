import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../models/clinical.models';
import { AuthStore } from './auth.store';

export const authGuard: CanActivateFn = async () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  await authStore.restoreSession();
  if (!authStore.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }
  const role = authStore.role();
  if (role === 'PATIENT') {
    await authStore.signOut(false);
    return router.createUrlTree(['/login']);
  }
  return true;
};

export const guestGuard: CanActivateFn = async () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  await authStore.restoreSession();
  if (!authStore.isAuthenticated()) {
    return true;
  }
  const role = authStore.role();
  if (role === 'ADMIN') {
    return router.createUrlTree(['/admin/professionals']);
  }
  if (role === 'PROFESSIONAL') {
    return router.createUrlTree(['/professional/home']);
  }
  return true;
};

export function roleGuard(allowedRoles: UserRole[]): CanActivateFn {
  return async () => {
    const authStore = inject(AuthStore);
    const router = inject(Router);
    await authStore.restoreSession();
    const role = authStore.role();
    if (!authStore.isAuthenticated() || !role) {
      return router.createUrlTree(['/login']);
    }
    if (allowedRoles.includes(role)) {
      return true;
    }
    if (role === 'ADMIN') {
      return router.createUrlTree(['/admin/professionals']);
    }
    if (role === 'PROFESSIONAL') {
      return router.createUrlTree(['/professional/home']);
    }
    return router.createUrlTree(['/login']);
  };
}
