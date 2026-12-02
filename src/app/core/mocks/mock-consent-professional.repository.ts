import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  DocumentType,
  PagedResult,
} from '../models/clinical.models';
import {
  AccessRequestItem,
  AccessRequestStatus,
  CreateAccessRequestBody,
  CreateEmergencyAccessBody,
  EmergencyAccessItem,
  PatientSearchResult,
} from '../../features/professional/access-requests/data/consent-professional.models';
import { ConsentProfessionalRepository } from '../../features/professional/access-requests/data/consent-professional.repository';

@Injectable()
export class MockConsentProfessionalRepository
  implements ConsentProfessionalRepository
{
  private readonly patientsByKey = new Map<string, PatientSearchResult>([
    [
      'DNI:70000001',
      {
        found: true,
        patientId: '22222222-0000-0000-0000-000000000001',
        fullName: 'Rosa Huamán',
        maskedDocument: '****0001',
        age: 52,
        hasAccount: true,
        authorization: 'AUTHORIZED',
        authorizationValidUntil: '2026-12-04T10:00:00Z',
      },
    ],
    [
      'DNI:70000002',
      {
        found: true,
        patientId: '22222222-0000-0000-0000-000000000002',
        fullName: 'Pedro Quispe',
        maskedDocument: '****0002',
        age: 44,
        hasAccount: true,
        authorization: 'NONE',
        authorizationValidUntil: null,
      },
    ],
    [
      'DNI:70000003',
      {
        found: true,
        patientId: '22222222-0000-0000-0000-000000000003',
        fullName: 'Jorge Quispe',
        maskedDocument: '****0003',
        age: 61,
        hasAccount: false,
        authorization: 'NONE',
        authorizationValidUntil: null,
      },
    ],
  ]);

  private sentRequests: AccessRequestItem[] = [
    {
      requestId: 'req-web-1',
      patient: {
        id: '22222222-0000-0000-0000-000000000001',
        fullName: 'Rosa Huamán (****0001)',
      },
      professional: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
      },
      purpose: 'CONSULTATION',
      scope: ['ALLERGIES', 'CONDITIONS', 'MEDICATIONS', 'OBSERVATIONS'],
      validityHours: 72,
      justification: 'Control ambulatorio de glucosa.',
      status: 'GRANTED',
      createdAt: '2026-12-01T09:00:00Z',
      decidedAt: '2026-12-01T09:15:00Z',
      consentId: 'consent-1',
    },
    {
      requestId: 'req-web-2',
      patient: {
        id: '22222222-0000-0000-0000-000000000004',
        fullName: 'Lucía Torres (****0004)',
      },
      professional: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
      },
      purpose: 'REFERRAL',
      scope: ['ALLERGIES', 'CONDITIONS', 'DOCUMENTS'],
      validityHours: 168,
      justification: 'Evaluación por especialidad medicina interna.',
      status: 'PENDING',
      createdAt: '2026-12-01T11:30:00Z',
    },
  ];

  searchPatient(
    documentType: DocumentType,
    documentNumber: string,
  ): Observable<PatientSearchResult> {
    const key = `${documentType}:${documentNumber.trim()}`;
    const found = this.patientsByKey.get(key);
    if (!found) {
      return of({
        found: false,
        hasAccount: false,
      });
    }
    return of({ ...found });
  }

  createAccessRequest(
    body: CreateAccessRequestBody,
  ): Observable<AccessRequestItem> {
    if (body.justification.trim().length < 10) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              title: 'Solicitud inválida',
              status: 400,
              detail: 'La justificación debe tener al menos 10 caracteres.',
            },
          }),
      );
    }

    const patientEntry = Array.from(this.patientsByKey.values()).find(
      (p) => p.patientId === body.patientId,
    );
    const created: AccessRequestItem = {
      requestId: `req-web-${Date.now()}`,
      patient: {
        id: body.patientId,
        fullName: patientEntry
          ? `${patientEntry.fullName} (${patientEntry.maskedDocument})`
          : body.patientId,
      },
      professional: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
      },
      purpose: body.purpose,
      scope: body.scope,
      validityHours: body.validityHours,
      justification: body.justification.trim(),
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    this.sentRequests = [created, ...this.sentRequests];

    for (const [k, val] of this.patientsByKey.entries()) {
      if (val.patientId === body.patientId) {
        this.patientsByKey.set(k, { ...val, authorization: 'PENDING' });
      }
    }
    return of(created);
  }

  getSentAccessRequests(
    status?: AccessRequestStatus,
    page = 1,
    size = 20,
  ): Observable<PagedResult<AccessRequestItem>> {
    const filtered = this.sentRequests.filter(
      (r) => !status || r.status === status,
    );
    const offset = Math.max(0, (page - 1) * size);
    return of({
      items: filtered.slice(offset, offset + size),
      page,
      size,
      total: filtered.length,
    });
  }

  createEmergencyAccess(
    body: CreateEmergencyAccessBody,
  ): Observable<EmergencyAccessItem> {
    if (body.justification.trim().length < 20) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              title: 'Solicitud inválida',
              status: 400,
              detail: 'La justificación clínica debe tener al menos 20 caracteres.',
            },
          }),
      );
    }
    if (body.password !== 'Demo1234!') {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 401,
            error: {
              title: 'Contraseña incorrecta',
              status: 401,
              detail: 'La reautenticación falló. Verifique su contraseña.',
            },
          }),
      );
    }

    const now = new Date();
    const endsAt = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();
    for (const [k, val] of this.patientsByKey.entries()) {
      if (val.patientId === body.patientId) {
        this.patientsByKey.set(k, {
          ...val,
          authorization: 'EMERGENCY_ACTIVE',
          authorizationValidUntil: endsAt,
        });
      }
    }
    return of({
      emergencyAccessId: `ea-web-${Date.now()}`,
      patient: { id: body.patientId, fullName: 'Paciente emergencia' },
      professional: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza',
      },
      reason: body.reason,
      justification: body.justification.trim(),
      startsAt: now.toISOString(),
      endsAt,
      scope: ['ALLERGIES', 'CONDITIONS', 'MEDICATIONS', 'OBSERVATIONS'],
      reviewStatus: 'PENDING',
    });
  }
}
