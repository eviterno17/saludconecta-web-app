import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../core/config/app-config';
import {
  AuthTokens,
  IdentityRepository,
  UpdateContactRequest,
  UserProfile,
} from './identity.repository';

@Injectable()
export class HttpIdentityRepository implements IdentityRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  signIn(email: string, password: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(
      `${this.config.apiBaseUrl}/api/v1/sessions`,
      { email: email.trim(), password },
    );
  }

  refresh(refreshToken: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(
      `${this.config.apiBaseUrl}/api/v1/sessions/refresh`,
      { refreshToken },
    );
  }

  signOut(): Observable<void> {
    return this.http.delete<void>(
      `${this.config.apiBaseUrl}/api/v1/sessions/current`,
    );
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.config.apiBaseUrl}/api/v1/me`);
  }

  updateContact(request: UpdateContactRequest): Observable<UserProfile> {
    return this.http.patch<UserProfile>(
      `${this.config.apiBaseUrl}/api/v1/me/contact`,
      request,
    );
  }
}
