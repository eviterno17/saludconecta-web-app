import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  AuthTokens,
  IdentityRepository,
  UpdateContactRequest,
  UserProfile,
} from '../../features/auth/data/identity.repository';

interface MockAccount {
  password: string;
  profile: UserProfile;
}

function makeFakeJwt(profile: UserProfile, expiresInSec = 600): string {
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      sub: profile.accountId,
      role: profile.role,
      establishmentId: profile.establishment?.establishmentId,
      patientId: profile.patientId,
      exp: Math.floor(Date.now() / 1000) + expiresInSec,
    }),
  );
  return `${header}.${payload}.mock-signature`;
}

@Injectable()
export class MockIdentityRepository implements IdentityRepository {
  private readonly accounts: Map<string, MockAccount> = new Map<
    string,
    MockAccount
  >([
    [
      'luis.mendoza@demo.saludconecta.pe',
      {
        password: 'Demo1234!',
        profile: {
          accountId: '01a2346b-b3c7-758e-829d-179a811cc597',
          role: 'PROFESSIONAL',
          firstNames: 'Luis',
          lastNames: 'Mendoza',
          email: 'luis.mendoza@demo.saludconecta.pe',
          phone: '+51 987654321',
          documentType: 'DNI',
          documentNumber: '40000002',
          patientId: null,
          establishment: {
            establishmentId: '11111111-0000-0000-0000-000000000001',
            name: 'C.S. Santa Rosa',
          },
          profession: 'PHYSICIAN',
        },
      },
    ],
    [
      'ana.salas@demo.saludconecta.pe',
      {
        password: 'Demo1234!',
        profile: {
          accountId: '01a2346b-b3c7-758e-829d-179a811cc598',
          role: 'PROFESSIONAL',
          firstNames: 'Ana',
          lastNames: 'Salas',
          email: 'ana.salas@demo.saludconecta.pe',
          phone: null,
          documentType: 'DNI',
          documentNumber: '40000003',
          patientId: null,
          establishment: {
            establishmentId: '11111111-0000-0000-0000-000000000002',
            name: 'Hospital Regional',
          },
          profession: 'PHYSICIAN',
        },
      },
    ],
    [
      'admin@demo.saludconecta.pe',
      {
        password: 'Demo1234!',
        profile: {
          accountId: '01a2346b-b0a2-75a2-93cd-2e9e605439fa',
          role: 'ADMIN',
          firstNames: 'Ana',
          lastNames: 'Admin',
          email: 'admin@demo.saludconecta.pe',
          phone: null,
          documentType: 'DNI',
          documentNumber: '40000001',
          patientId: null,
          establishment: {
            establishmentId: '11111111-0000-0000-0000-000000000001',
            name: 'C.S. Santa Rosa',
          },
          profession: null,
        },
      },
    ],
    [
      'rosa@demo.saludconecta.pe',
      {
        password: 'Demo1234!',
        profile: {
          accountId: '01a2346b-b815-772d-8127-1a8e8d94125a',
          role: 'PATIENT',
          firstNames: 'Rosa',
          lastNames: 'Huamán',
          email: 'rosa@demo.saludconecta.pe',
          phone: null,
          documentType: 'DNI',
          documentNumber: '70000001',
          patientId: '22222222-0000-0000-0000-000000000001',
          establishment: null,
          profession: null,
        },
      },
    ],
  ]);

  private currentEmail = 'luis.mendoza@demo.saludconecta.pe';

  signIn(email: string, password: string): Observable<AuthTokens> {
    const normalized = email.trim().toLowerCase();
    const found = this.accounts.get(normalized);
    if (!found || found.password !== password) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              title: 'Credenciales inválidas',
              status: 401,
              detail: 'El correo o la contraseña no son correctos.',
            },
          }),
      );
    }
    this.currentEmail = normalized;
    return of({
      accessToken: makeFakeJwt(found.profile),
      expiresIn: 600,
      refreshToken: `mock-refresh-${normalized}`,
      role: found.profile.role,
    });
  }

  refresh(refreshToken: string): Observable<AuthTokens> {
    const email = refreshToken.replace('mock-refresh-', '');
    const found = this.accounts.get(email) ?? this.accounts.get(this.currentEmail);
    if (!found) {
      return throwError(() => new HttpErrorResponse({ status: 401 }));
    }
    this.currentEmail = found.profile.email;
    return of({
      accessToken: makeFakeJwt(found.profile),
      expiresIn: 600,
      refreshToken: `mock-refresh-${found.profile.email}`,
      role: found.profile.role,
    });
  }

  signOut(): Observable<void> {
    return of(void 0);
  }

  getProfile(): Observable<UserProfile> {
    const found = this.accounts.get(this.currentEmail);
    if (!found) {
      return throwError(() => new HttpErrorResponse({ status: 401 }));
    }
    return of({ ...found.profile });
  }

  updateContact(request: UpdateContactRequest): Observable<UserProfile> {
    const found = this.accounts.get(this.currentEmail);
    if (!found) {
      return throwError(() => new HttpErrorResponse({ status: 401 }));
    }
    const updated: UserProfile = {
      ...found.profile,
      email: request.email.trim(),
      phone: request.phone?.trim() || null,
    };
    this.accounts.set(this.currentEmail, {
      ...found,
      profile: updated,
    });
    return of({ ...updated });
  }
}
