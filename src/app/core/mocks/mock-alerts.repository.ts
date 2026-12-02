import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  AlertEvidenceItem,
  AlertListResponse,
  AlertPriority,
  AlertReview,
  AlertsRepository,
  AlertStatus,
  ClinicalAlert,
  CreateAlertReviewRequest,
} from '../../features/professional/patient/alerts/data/alerts.repository';

@Injectable()
export class MockAlertsRepository implements AlertsRepository {
  private alerts: ClinicalAlert[] = [
    {
      alertId: '58740df0-d0c2-4a8a-8e61-df763d2613c1',
      patientId: '22222222-0000-0000-0000-000000000001',
      rule: {
        ruleId: 'R4',
        version: 1,
        description: 'Resultado de laboratorio fuera de rango crítico',
      },
      priority: 'HIGH',
      status: 'NEW',
      title: 'Glucosa crítica (420 mg/dL)',
      createdAt: '2026-12-01T14:05:00Z',
    },
    {
      alertId: 'alert-2',
      patientId: '22222222-0000-0000-0000-000000000001',
      rule: {
        ruleId: 'R2',
        version: 1,
        description: 'HbA1c por encima del rango objetivo',
      },
      priority: 'MEDIUM',
      status: 'NEW',
      title: 'HbA1c elevada (8.2 %)',
      createdAt: '2026-11-20T10:00:00Z',
    },
  ];

  private readonly evidenceByAlert: Record<string, AlertEvidenceItem[]> = {
    '58740df0-d0c2-4a8a-8e61-df763d2613c1': [
      {
        resourceId: '1348df1a-20dd-4374-b978-fd44723991dc',
        resourceType: 'Observation',
        display: 'Glucosa',
        value: '420 mg/dL',
        date: '2026-11-26T03:10:00Z',
        provenance: {
          sourceId: 'fuente-b',
          establishmentName: 'Hospital Regional',
          recordedAt: '2026-11-26T03:10:00Z',
          author: 'Martín Vega',
          validationStatus: 'VALIDATED',
        },
      },
    ],
  };

  private readonly reviewsByAlert: Record<string, AlertReview[]> = {};

  getPatientAlerts(
    patientId: string,
    filters?: { priority?: AlertPriority; status?: AlertStatus },
  ): Observable<AlertListResponse> {
    const priorityRank: Record<AlertPriority, number> = {
      HIGH: 0,
      MEDIUM: 1,
      LOW: 2,
    };
    const filtered = this.alerts
      .filter((a) => a.patientId === patientId)
      .filter((a) => !filters?.priority || a.priority === filters.priority)
      .filter((a) => !filters?.status || a.status === filters.status)
      .sort((a, b) => {
        const diff = priorityRank[a.priority] - priorityRank[b.priority];
        if (diff !== 0) {
          return diff;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });

    return of({
      items: filtered,
      message:
        filtered.length === 0
          ? 'No se detectaron alertas con las reglas actuales. Esto no descarta riesgos clínicos.'
          : null,
    });
  }

  getAlert(alertId: string): Observable<ClinicalAlert> {
    return of(
      this.alerts.find((a) => a.alertId === alertId) ?? this.alerts[0],
    );
  }

  getAlertEvidence(alertId: string): Observable<AlertEvidenceItem[]> {
    return of(this.evidenceByAlert[alertId] ?? []);
  }

  getAlertReviews(alertId: string): Observable<AlertReview[]> {
    return of(this.reviewsByAlert[alertId] ?? []);
  }

  createAlertReview(
    alertId: string,
    body: CreateAlertReviewRequest,
  ): Observable<AlertReview> {
    const review: AlertReview = {
      reviewId: `rev-${Date.now()}`,
      decision: body.decision,
      observation: body.observation,
      reviewer: {
        id: '01a2346b-b3c7-758e-829d-179a811cc597',
        fullName: 'Luis Mendoza',
      },
      reviewedAt: new Date().toISOString(),
    };
    this.reviewsByAlert[alertId] = [
      review,
      ...(this.reviewsByAlert[alertId] ?? []),
    ];
    this.alerts = this.alerts.map((a) =>
      a.alertId === alertId ? { ...a, status: 'REVIEWED' } : a,
    );
    return of(review);
  }
}
