import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, of, throwError } from 'rxjs';
import { AuthTokens, IDENTITY_REPOSITORY, UserProfile } from '../../features/auth/data/identity.repository';
import { APP_CONFIG } from '../config/app-config';
import { parseApiError } from '../http/api-error';
import { APP_STRINGS } from '../l10n/app-strings';
import { UserRole } from '../models/clinical.models';
import { TokenSessionStorage } from './token-session.storage';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly identityRepo = inject(IDENTITY_REPOSITORY);
  private readonly storage = inject(TokenSessionStorage);
  private readonly config = inject(APP_CONFIG);
  private readonly router = inject(Router);
  private readonly rawHttp = new HttpClient(inject(HttpBackend));

  private readonly profileSignal = signal<UserProfile | null>(null);
  private readonly loadingSignal = signal<boolean>(false);

  readonly tokens = this.storage.tokens;
  readonly claims = this.storage.claims;
  readonly isAuthenticated = this.storage.isAuthenticated;
  readonly showExpiryWarning = this.storage.showExpiryWarning;
  readonly profile = this.profileSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();

  readonly role = computed<UserRole | null>(() => {
    return (
      this.profileSignal()?.role ??
      this.tokens()?.role ??
      this.claims()?.role ??
      null
    );
  });

  readonly isProfessional = computed(() => this.role() === 'PROFESSIONAL');
  readonly isAdmin = computed(() => this.role() === 'ADMIN');

  async signIn(email: string, password: string): Promise<void> {
    this.loadingSignal.set(true);
    let signedRole: UserRole | null = null;
    try {
      const tokens = await firstValueFrom(
        this.identityRepo.signIn(email, password),
      );
      this.storage.setTokens(tokens);

      if (tokens.role === 'PATIENT') {
        await this.signOut(false);
        throw new Error(APP_STRINGS.auth.patientBlockedNotice);
      }

      const profile = await firstValueFrom(this.identityRepo.getProfile());
      this.profileSignal.set(profile);
      signedRole = profile.role;
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === APP_STRINGS.auth.patientBlockedNotice
      ) {
        throw error;
      }
      throw parseApiError(error);
    } finally {
      this.loadingSignal.set(false);
    }
    if (signedRole) {
      await this.navigateByRole(signedRole);
    }
  }

  async restoreSession(): Promise<void> {
    if (!this.isAuthenticated()) {
      return;
    }
    if (this.profileSignal()) {
      return;
    }
    try {
      const profile = await firstValueFrom(this.identityRepo.getProfile());
      if (profile.role === 'PATIENT') {
        await this.signOut(true);
        return;
      }
      this.profileSignal.set(profile);
    } catch {
      this.clearLocalSession();
    }
  }

  async refreshSession(): Promise<boolean> {
    const current = this.tokens();
    if (!current) {
      return false;
    }
    try {
      const nextTokens = await firstValueFrom(
        this.config.useMocks
          ? this.identityRepo.refresh(current.refreshToken)
          : this.rawHttp.post<AuthTokens>(
              `${this.config.apiBaseUrl}/api/v1/sessions/refresh`,
              { refreshToken: current.refreshToken },
            ),
      );
      this.storage.setTokens(nextTokens);
      this.storage.dismissWarning();
      return true;
    } catch {
      await this.signOut(true);
      return false;
    }
  }

  async updateContact(email: string, phone?: string | null): Promise<UserProfile> {
    const updated = await firstValueFrom(
      this.identityRepo.updateContact({ email, phone }),
    );
    this.profileSignal.set(updated);
    return updated;
  }

  async signOut(redirectToLogin = true): Promise<void> {
    try {
      if (this.tokens()) {
        await firstValueFrom(
          this.identityRepo.signOut().pipe(
            catchError((err: HttpErrorResponse) => {
              if (err.status === 401 || err.status === 0) {
                return of(void 0);
              }
              return throwError(() => err);
            }),
          ),
        );
      }
    } catch {
      void 0;
    }
    this.clearLocalSession();
    if (redirectToLogin) {
      await this.router.navigateByUrl('/login');
    }
  }

  private clearLocalSession(): void {
    this.profileSignal.set(null);
    this.storage.clear();
  }

  async navigateByRole(role: UserRole): Promise<void> {
    if (role === 'ADMIN') {
      await this.router.navigateByUrl('/admin/professionals');
      return;
    }
    if (role === 'PROFESSIONAL') {
      await this.router.navigateByUrl('/professional/home');
      return;
    }
    await this.router.navigateByUrl('/login');
  }
}
