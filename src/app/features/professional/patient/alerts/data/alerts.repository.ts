import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Provenance } from '../../../../../core/models/clinical.models';

export type AlertPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type AlertStatus = 'NEW' | 'REVIEWED';
export type AlertReviewDecision = 'CONFIRMED' | 'DISMISSED' | 'NEEDS_FOLLOW_UP';

export interface AlertRule {
  ruleId: string;
  version: number;
  description: string;
}

export interface ClinicalAlert {
  alertId: string;
  patientId: string;
  rule: AlertRule;
  priority: AlertPriority;
  status: AlertStatus;
  title: string;
  createdAt: string;
}

export interface AlertListResponse {
  items: ClinicalAlert[];
  message?: string | null;
}

export interface AlertEvidenceItem {
  resourceId: string;
  resourceType: string;
  display: string;
  value?: string | null;
  date?: string | null;
  provenance: Provenance;
}

export interface AlertReview {
  reviewId: string;
  decision: AlertReviewDecision;
  observation: string;
  reviewer: {
    id: string;
    fullName: string;
  };
  reviewedAt: string;
}

export interface CreateAlertReviewRequest {
  decision: AlertReviewDecision;
  observation: string;
}

export interface AlertsRepository {
  getPatientAlerts(
    patientId: string,
    filters?: { priority?: AlertPriority; status?: AlertStatus },
  ): Observable<AlertListResponse>;
  getAlert(alertId: string): Observable<ClinicalAlert>;
  getAlertEvidence(alertId: string): Observable<AlertEvidenceItem[]>;
  getAlertReviews(alertId: string): Observable<AlertReview[]>;
  createAlertReview(
    alertId: string,
    body: CreateAlertReviewRequest,
  ): Observable<AlertReview>;
}

export const ALERTS_REPOSITORY = new InjectionToken<AlertsRepository>(
  'ALERTS_REPOSITORY',
);
