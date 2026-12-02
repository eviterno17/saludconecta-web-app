import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { Establishment, PagedResult } from '../models/clinical.models';
import {
  EmergencyAccessRecord,
  EmergencyReviewStatus,
  ProfessionalAccount,
  ProfessionalFilter,
  RegisterProfessionalRequest,
  ReviewEmergencyAccessBody,
} from '../../features/admin/data/admin.models';
import { AdminRepository } from '../../features/admin/data/admin.repository';

@Injectable()
export class MockAdminRepository implements AdminRepository {
  private readonly establishments: Establishment[] = [
    {
      establishmentId: '11111111-0000-0000-0000-000000000001',
      name: 'C.S. Santa Rosa',
      level: 'I-3',
      district: 'San Juan de Lurigancho',
    },
    {
      establishmentId: '11111111-0000-0000-0000-000000000002',
      name: 'Hospital Regional',
      level: 'II-2',
      district: 'Cercado',
    },
  ];

  private professionals: ProfessionalAccount[] = [
    {
      accountId: '01a2346b-b3c7-758e-829d-179a811cc597',
      fullName: 'Luis Mendoza Paredes',
      documentNumber: '40000001',
      email: 'luis.mendoza@demo.saludconecta.pe',
      profession: 'PHYSICIAN',
      establishment: {
        establishmentId: '11111111-0000-0000-0000-000000000001',
        name: 'C.S. Santa Rosa',
      },
      status: 'ACTIVE',
      createdAt: '2026-06-15T10:00:00Z',
    },
    {
      accountId: 'prof-2',
      fullName: 'Martín Vega Ruiz',
      documentNumber: '40000002',
      email: 'martin.vega@demo.saludconecta.pe',
      profession: 'PHYSICIAN',
      establishment: {
        establishmentId: '11111111-0000-0000-0000-000000000002',
        name: 'Hospital Regional',
      },
      status: 'ACTIVE',
      createdAt: '2026-07-02T09:00:00Z',
    },
    {
      accountId: 'prof-3',
      fullName: 'Carmen Torres Salazar',
      documentNumber: '40000003',
      email: 'carmen.torres@demo.saludconecta.pe',
      profession: 'NURSE',
      establishment: {
        establishmentId: '11111111-0000-0000-0000-000000000001',
        name: 'C.S. Santa Rosa',
      },
      status: 'INACTIVE',
      createdAt: '2026-05-10T08:00:00Z',
    },
  ];

  private emergencyAccesses: EmergencyAccessRecord[] = [
    {
      emergencyAccessId: 'ea-1',
      patient: { id: '22222222-0000-0000-0000-000000000003', fullName: 'Jorge Quispe' },
      professional: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza Paredes',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
        profession: 'PHYSICIAN',
      },
      reason: 'Emergencia vital sin acompañante',
      justification:
        'Paciente ingresa por dolor torácico agudo y disnea; requiere verificar alergias y medicación.',
      startsAt: '2026-12-01T18:10:00Z',
      endsAt: '2026-12-02T18:10:00Z',
      scope: ['ALLERGIES', 'CONDITIONS', 'MEDICATIONS', 'OBSERVATIONS'],
      reviewStatus: 'PENDING',
      reviewedBy: null,
      reviewObservation: null,
    },
    {
      emergencyAccessId: 'ea-2',
      patient: { id: '22222222-0000-0000-0000-000000000001', fullName: 'Rosa Huamán' },
      professional: {
        id: 'prof-2',
        fullName: 'Martín Vega Ruiz',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000002',
          name: 'Hospital Regional',
        },
        profession: 'PHYSICIAN',
      },
      reason: 'Hiperglicemia severa en guardia nocturna',
      justification:
        'Paciente ingresa desorientada con glucosa capilar > 400 mg/dL en sala de trauma shock.',
      startsAt: '2026-11-26T02:50:00Z',
      endsAt: '2026-11-27T02:50:00Z',
      scope: ['ALLERGIES', 'MEDICATIONS', 'OBSERVATIONS'],
      reviewStatus: 'JUSTIFIED',
      reviewedBy: { id: 'admin-1', fullName: 'Ana Administración' },
      reviewObservation: 'Validado contra registro de atención en guardia de emergencia.',
    },
  ];

  getEstablishments(): Observable<Establishment[]> {
    return of([...this.establishments]);
  }

  getProfessionals(
    filter?: ProfessionalFilter,
  ): Observable<PagedResult<ProfessionalAccount>> {
    let items = [...this.professionals];
    if (filter?.document) {
      const doc = filter.document.trim().toLowerCase();
      items = items.filter(
        (p) =>
          p.documentNumber.toLowerCase().includes(doc) ||
          p.fullName.toLowerCase().includes(doc),
      );
    }
    if (filter?.establishmentId) {
      items = items.filter(
        (p) => p.establishment.establishmentId === filter.establishmentId,
      );
    }
    if (filter?.profession) {
      items = items.filter((p) => p.profession === filter.profession);
    }
    if (filter?.status) {
      items = items.filter((p) => p.status === filter.status);
    }
    return of({
      items,
      page: filter?.page ?? 1,
      size: filter?.size ?? 20,
      total: items.length,
    });
  }

  registerProfessional(
    body: RegisterProfessionalRequest,
  ): Observable<ProfessionalAccount> {
    if (
      this.professionals.some(
        (p) =>
          p.documentNumber === body.documentNumber ||
          p.email.toLowerCase() === body.email.toLowerCase(),
      )
    ) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: {
              title: 'Profesional ya registrado',
              status: 409,
              detail: 'Ya existe una cuenta con ese documento o correo.',
            },
          }),
      );
    }
    const est = this.establishments.find(
      (e) => e.establishmentId === body.establishmentId,
    ) ?? { establishmentId: body.establishmentId, name: 'Establecimiento asignado' };
    const created: ProfessionalAccount = {
      accountId: `prof-${Date.now()}`,
      fullName: `${body.firstNames} ${body.lastNames}`,
      documentNumber: body.documentNumber,
      email: body.email,
      profession: body.profession,
      establishment: { establishmentId: est.establishmentId, name: est.name },
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
    };
    this.professionals = [created, ...this.professionals];
    return of(created);
  }

  getProfessional(accountId: string): Observable<ProfessionalAccount> {
    const found = this.professionals.find((p) => p.accountId === accountId);
    if (!found) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { title: 'No encontrado', status: 404, detail: 'Cuenta no encontrada.' },
          }),
      );
    }
    return of(found);
  }

  deactivateProfessional(accountId: string): Observable<ProfessionalAccount> {
    const idx = this.professionals.findIndex((p) => p.accountId === accountId);
    if (idx === -1) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { title: 'No encontrado', status: 404 },
          }),
      );
    }
    const updated: ProfessionalAccount = {
      ...this.professionals[idx],
      status: 'INACTIVE',
    };
    this.professionals[idx] = updated;
    return of(updated);
  }

  getEmergencyAccesses(
    reviewStatus?: EmergencyReviewStatus | '',
    page = 1,
    size = 20,
  ): Observable<PagedResult<EmergencyAccessRecord>> {
    let items = [...this.emergencyAccesses];
    if (reviewStatus) {
      items = items.filter((e) => e.reviewStatus === reviewStatus);
    }
    return of({ items, page, size, total: items.length });
  }

  reviewEmergencyAccess(
    emergencyAccessId: string,
    body: ReviewEmergencyAccessBody,
  ): Observable<EmergencyAccessRecord> {
    const idx = this.emergencyAccesses.findIndex(
      (e) => e.emergencyAccessId === emergencyAccessId,
    );
    if (idx === -1) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: { title: 'Acceso de emergencia no encontrado', status: 404 },
          }),
      );
    }
    const updated: EmergencyAccessRecord = {
      ...this.emergencyAccesses[idx],
      reviewStatus: body.decision,
      reviewObservation: body.observation,
      reviewedBy: { id: 'admin-1', fullName: 'Ana Administración' },
    };
    this.emergencyAccesses[idx] = updated;
    return of(updated);
  }
}
