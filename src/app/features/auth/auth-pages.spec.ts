import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

@Component({ template: '' })
class StubPageComponent {}
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { AppShellComponent } from '../../core/layout/app-shell.component';
import { MockIdentityRepository } from '../../core/mocks/mock-identity.repository';
import { MockNotificationsRepository } from '../../core/mocks/mock-notifications.repository';
import { NOTIFICATIONS_REPOSITORY } from '../../core/notifications/notifications.repository';
import { NotificationsStore } from '../../core/notifications/notifications.store';
import { AuthStore } from '../../core/auth/auth.store';
import { TokenSessionStorage } from '../../core/auth/token-session.storage';
import { IDENTITY_REPOSITORY } from './data/identity.repository';
import { LoginPageComponent } from './login/login.page';
import { ProfilePageComponent } from './profile/profile.page';

describe('Auth pages and AppShell', () => {
  let authStore: AuthStore;
  let storage: TokenSessionStorage;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginPageComponent, ProfilePageComponent, AppShellComponent],
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'login', component: StubPageComponent },
          { path: 'profile', component: StubPageComponent },
          { path: 'admin/professionals', component: StubPageComponent },
          { path: 'admin/emergency-reviews', component: StubPageComponent },
          { path: 'professional/home', component: StubPageComponent },
          { path: 'professional/requests', component: StubPageComponent },
        ]),
        { provide: IDENTITY_REPOSITORY, useClass: MockIdentityRepository },
        {
          provide: NOTIFICATIONS_REPOSITORY,
          useClass: MockNotificationsRepository,
        },
      ],
    }).compileComponents();
    authStore = TestBed.inject(AuthStore);
    storage = TestBed.inject(TokenSessionStorage);
  });

  afterEach(() => {
    TestBed.inject(NotificationsStore).clear();
    storage.clear();
  });

  it('shows validation message on empty submit in LoginPage', async () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.detectChanges();
    await fixture.componentInstance.submit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Ingrese su correo y contraseña.',
    );
  });

  it('rejects patient login inside LoginPage', async () => {
    const fixture = TestBed.createComponent(LoginPageComponent);
    fixture.componentInstance.email = 'rosa@demo.saludconecta.pe';
    fixture.componentInstance.password = 'Demo1234!';
    await fixture.componentInstance.submit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      APP_STRINGS.auth.patientBlockedNotice,
    );
  });

  it('renders AppShell without search bar for ADMIN and loads notifications', async () => {
    await authStore.signIn('admin@demo.saludconecta.pe', 'Demo1234!');
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('input#topbar-patient-search')).toBeNull();
    expect(el.textContent).toContain('Personal de salud');
    expect(el.textContent).toContain('Accesos de emergencia');
    fixture.destroy();
  });

  it('updates contact fields in ProfilePage', async () => {
    await authStore.signIn('luis.mendoza@demo.saludconecta.pe', 'Demo1234!');
    const fixture = TestBed.createComponent(ProfilePageComponent);
    await fixture.componentInstance.ngOnInit();
    fixture.detectChanges();
    fixture.componentInstance.phone = '+51 999888777';
    await fixture.componentInstance.saveContact();
    expect(authStore.profile()?.phone).toBe('+51 999888777');
  });
});
