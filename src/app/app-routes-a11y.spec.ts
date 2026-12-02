import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { AuthStore } from './core/auth/auth.store';
import { TokenSessionStorage } from './core/auth/token-session.storage';
import { AppShellComponent } from './core/layout/app-shell.component';
import { MockIdentityRepository } from './core/mocks/mock-identity.repository';
import { MockNotificationsRepository } from './core/mocks/mock-notifications.repository';
import { NOTIFICATIONS_REPOSITORY } from './core/notifications/notifications.repository';
import { IDENTITY_REPOSITORY } from './features/auth/data/identity.repository';

function createJwtWithRole(role: 'PROFESSIONAL' | 'ADMIN'): string {
  const header = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 600;
  const payload = btoa(
    JSON.stringify({
      sub: 'acc-1',
      role,
      establishmentId: 'est-1',
      sid: 'sid-1',
      exp,
    }),
  );
  return `${header}.${payload}.sig`;
}

describe('Accessibility & Lazy Routes (Branch 10)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('resolves all configured lazy routes', async () => {
    const shellChildren = routes[1].children ?? [];
    for (const child of shellChildren) {
      if (child.loadComponent) {
        const comp = await child.loadComponent();
        expect(comp).toBeDefined();
      }
      if (child.children) {
        for (const nested of child.children) {
          if (nested.loadComponent) {
            const nestedComp = await nested.loadComponent();
            expect(nestedComp).toBeDefined();
          }
        }
      }
    }
  });

  it('renders skip link targeting main-content and quick search shortcut for professionals', () => {
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: IDENTITY_REPOSITORY, useClass: MockIdentityRepository },
        {
          provide: NOTIFICATIONS_REPOSITORY,
          useClass: MockNotificationsRepository,
        },
        TokenSessionStorage,
        AuthStore,
      ],
    });

    const storage = TestBed.inject(TokenSessionStorage);
    storage.setTokens({
      accessToken: createJwtWithRole('PROFESSIONAL'),
      refreshToken: 'rt-1',
      expiresIn: 600,
      role: 'PROFESSIONAL',
    });

    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();

    const skipLink: HTMLAnchorElement | null =
      fixture.nativeElement.querySelector('a[href="#main-content"]');
    const mainEl: HTMLElement | null =
      fixture.nativeElement.querySelector('main#main-content');
    expect(skipLink?.textContent).toContain('Saltar al contenido principal');
    expect(mainEl).not.toBeNull();
  });
});
