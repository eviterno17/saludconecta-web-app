import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { ProvenanceDetail } from '../models/clinical.models';
import {
  ClinicalSummary,
  PatientAuthorizationStatus,
} from '../../features/professional/patient/data/clinical-consultation.models';
import { ClinicalConsultationRepository } from '../../features/professional/patient/data/clinical-consultation.repository';

@Injectable()
export class MockClinicalConsultationRepository
  implements ClinicalConsultationRepository
{
  private readonly summaryByPatient: Record<string, ClinicalSummary> = {
    '22222222-0000-0000-0000-000000000001': {
      patientId: '22222222-0000-0000-0000-000000000001',
      coverage: {
        status: 'COMPLETE',
        lastUpdatedAt: '2026-12-01T14:00:00Z',
        sources: [
          {
            sourceId: 'fuente-a',
            name: 'C.S. Santa Rosa',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T13:55:00Z',
          },
          {
            sourceId: 'fuente-b',
            name: 'Hospital Regional',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T14:00:00Z',
          },
        ],
      },
      allergies: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'alg-1',
            substance: 'Penicilina',
            criticality: 'HIGH',
            reaction: 'Urticaria severa',
            recordedAt: '2026-08-10T10:00:00Z',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-08-10T10:00:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      conditions: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'cond-1',
            description: 'Diabetes mellitus tipo 2',
            clinicalStatus: 'ACTIVE',
            onsetDate: '2024-05-12',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-10-12T09:15:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      medications: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'med-1',
            name: 'Metformina 850 mg',
            dosage: '1 tableta cada 12 horas',
            status: 'ACTIVE',
            effectiveFrom: '2026-09-01',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-09-01T11:30:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      latestObservations: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: '1348df1a-20dd-4374-b978-fd44723991dc',
            code: '2345-7',
            display: 'Glucosa',
            value: 420,
            unit: 'mg/dL',
            referenceLow: 70,
            referenceHigh: 100,
            interpretation: 'CRITICAL',
            effectiveAt: '2026-11-26T03:10:00Z',
            provenance: {
              sourceId: 'fuente-b',
              establishmentId: '11111111-0000-0000-0000-000000000002',
              establishmentName: 'Hospital Regional',
              recordedAt: '2026-11-26T03:10:00Z',
              author: 'Martín Vega',
              validationStatus: 'VALIDATED',
            },
          },
          {
            recordId: 'obs-hba1c',
            code: '4548-4',
            display: 'Hemoglobina glicosilada (HbA1c)',
            value: 8.2,
            unit: '%',
            referenceLow: 4,
            referenceHigh: 5.7,
            interpretation: 'HIGH',
            effectiveAt: '2026-09-20T09:00:00Z',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-09-20T09:00:00Z',
              author: 'Carmen Torres',
              validationStatus: 'NOT_VALIDATED',
            },
          },
        ],
      },
    },
    '22222222-0000-0000-0000-000000000002': {
      patientId: '22222222-0000-0000-0000-000000000002',
      coverage: {
        status: 'PARTIAL',
        lastUpdatedAt: '2026-12-01T10:00:00Z',
        sources: [
          {
            sourceId: 'fuente-a',
            name: 'C.S. Santa Rosa',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T10:00:00Z',
          },
          {
            sourceId: 'fuente-b',
            name: 'Hospital Regional',
            status: 'UNAVAILABLE',
            lastUpdatedAt: '2026-12-01T09:45:00Z',
          },
        ],
      },
      allergies: { status: 'NOT_AVAILABLE', items: [] },
      conditions: { status: 'NOT_AVAILABLE', items: [] },
      medications: { status: 'NOT_AVAILABLE', items: [] },
      latestObservations: { status: 'NOT_AUTHORIZED', items: [] },
    },
  };

  getAuthorizationStatus(
    patientId: string,
  ): Observable<PatientAuthorizationStatus> {
    if (patientId === '22222222-0000-0000-0000-000000000003') {
      return of({
        status: 'EMERGENCY_ACTIVE',
        validUntil: '2026-12-03T12:00:00Z',
      });
    }
    return of({
      status: 'AUTHORIZED',
      validUntil: '2026-12-04T10:00:00Z',
    });
  }

  getSummary(patientId: string): Observable<ClinicalSummary> {
    const found = this.summaryByPatient[patientId];
    if (!found) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: {
              title: 'Sin consentimiento vigente',
              status: 403,
              detail:
                'No cuenta con consentimiento ni acceso de emergencia vigente para este paciente.',
            },
          }),
      );
    }
    return of(found);
  }

  getProvenance(
    patientId: string,
    recordId: string,
  ): Observable<ProvenanceDetail> {
    const summary = this.summaryByPatient[patientId];
    const items = summary
      ? [
          ...summary.allergies.items,
          ...summary.conditions.items,
          ...summary.medications.items,
          ...summary.latestObservations.items,
        ]
      : [];
    const matched = items.find((item) => item.recordId === recordId);
    return of({
      recordId,
      resourceType: 'ClinicalResource',
      provenance: matched?.provenance ?? {
        sourceId: 'fuente-a',
        establishmentId: '11111111-0000-0000-0000-000000000001',
        establishmentName: 'C.S. Santa Rosa',
        recordedAt: '2026-12-01T10:00:00Z',
        author: 'Luis Mendoza',
        validationStatus: 'VALIDATED',
      },
      sourceVersion: '2',
      integratedAt: '2026-12-01T14:02:00Z',
    });
  }
}
