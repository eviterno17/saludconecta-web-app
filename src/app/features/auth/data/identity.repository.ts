import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DocumentType,
  EstablishmentSummary,
  UserRole,
} from '../../../core/models/clinical.models';

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  role: UserRole;
}

export interface UserProfile {
  accountId: string;
  role: UserRole;
  firstNames: string;
  lastNames: string;
  email: string;
  phone?: string | null;
  documentType: DocumentType;
  documentNumber: string;
  patientId?: string | null;
  establishment?: EstablishmentSummary | null;
  profession?: string | null;
}

export interface UpdateContactRequest {
  email: string;
  phone?: string | null;
}

export interface IdentityRepository {
  signIn(email: string, password: string): Observable<AuthTokens>;
  refresh(refreshToken: string): Observable<AuthTokens>;
  signOut(): Observable<void>;
  getProfile(): Observable<UserProfile>;
  updateContact(request: UpdateContactRequest): Observable<UserProfile>;
}

export const IDENTITY_REPOSITORY = new InjectionToken<IdentityRepository>(
  'IDENTITY_REPOSITORY',
);
