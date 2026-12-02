import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

@Component({ template: '' })
class DummyRouteComponent {}
import { IDENTITY_REPOSITORY } from '../../features/auth/data/identity.repository';
import { MockIdentityRepository } from '../mocks/mock-identity.repository';
import { roleGuard } from './auth.guard';
import { AuthStore } from './auth.store';
import { parseJwtClaims } from './jwt-claims';
import { TokenSessionStorage } from './token-session.storage';

describe('AuthStore, JWT claims, and Role Guards', () => {
  let authStore: AuthStore;
  let storage: TokenSessionStorage;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'login', component: DummyRouteComponent },
          { path: 'admin/professionals', component: DummyRouteComponent },
          { path: 'professional/home', component: DummyRouteComponent },
        ]),
        { provide: IDENTITY_REPOSITORY, useClass: MockIdentityRepository },
      ],
    });
    authStore = TestBed.inject(AuthStore);
    storage = TestBed.inject(TokenSessionStorage);
  });

  afterEach(() => {
    storage.clear();
  });

  it('decodes JWT claims safely', () => {
    const header = btoa(JSON.stringify({ alg: 'RS256' }));
    const payload = btoa(
      JSON.stringify({ sub: 'u1', role: 'PROFESSIONAL', establishmentId: 'e1' }),
    );
    const claims = parseJwtClaims(`${header}.${payload}.sig`);
    expect(claims?.sub).toBe('u1');
    expect(claims?.role).toBe('PROFESSIONAL');
    expect(claims?.establishmentId).toBe('e1');
  });

  it('blocks PATIENT accounts from signing into the web portal', async () => {
    await expectAsync(
      authStore.signIn('rosa@demo.saludconecta.pe', 'Demo1234!'),
    ).toBeRejectedWithError(/aplicación móvil/i);
    expect(authStore.isAuthenticated()).toBeFalse();
  });

  it('prevents ADMIN from accessing PROFESSIONAL patient routes via roleGuard', async () => {
    await authStore.signIn('admin@demo.saludconecta.pe', 'Demo1234!');
    expect(authStore.isAdmin()).toBeTrue();

    const guardFn = roleGuard(['PROFESSIONAL']);
    const result = await TestBed.runInInjectionContext(() =>
      guardFn({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(result instanceof UrlTree).toBeTrue();
    expect((result as UrlTree).toString()).toBe('/admin/professionals');
  });

  it('invokes registered session cleanup hooks on signOut', async () => {
    let cleaned = false;
    storage.registerSessionClearHook(() => {
      cleaned = true;
    });
    await authStore.signIn('luis.mendoza@demo.saludconecta.pe', 'Demo1234!');
    await authStore.signOut(false);
    expect(cleaned).toBeTrue();
    expect(authStore.isAuthenticated()).toBeFalse();
  });
});
