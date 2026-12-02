import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../../../core/config/app-config';
import {
  AlertEvidenceItem,
  AlertListResponse,
  AlertPriority,
  AlertReview,
  AlertsRepository,
  AlertStatus,
  ClinicalAlert,
  CreateAlertReviewRequest,
} from './alerts.repository';

@Injectable()
export class HttpAlertsRepository implements AlertsRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getPatientAlerts(
    patientId: string,
    filters?: { priority?: AlertPriority; status?: AlertStatus },
  ): Observable<AlertListResponse> {
    let params = new HttpParams();
    if (filters?.priority) {
      params = params.set('priority', filters.priority);
    }
    if (filters?.status) {
      params = params.set('status', filters.status);
    }
    return this.http.get<AlertListResponse>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/alerts`,
      { params },
    );
  }

  getAlert(alertId: string): Observable<ClinicalAlert> {
    return this.http.get<ClinicalAlert>(
      `${this.config.apiBaseUrl}/api/v1/alerts/${alertId}`,
    );
  }

  getAlertEvidence(alertId: string): Observable<AlertEvidenceItem[]> {
    return this.http.get<AlertEvidenceItem[]>(
      `${this.config.apiBaseUrl}/api/v1/alerts/${alertId}/evidence`,
    );
  }

  getAlertReviews(alertId: string): Observable<AlertReview[]> {
    return this.http.get<AlertReview[]>(
      `${this.config.apiBaseUrl}/api/v1/alerts/${alertId}/reviews`,
    );
  }

  createAlertReview(
    alertId: string,
    body: CreateAlertReviewRequest,
  ): Observable<AlertReview> {
    return this.http.post<AlertReview>(
      `${this.config.apiBaseUrl}/api/v1/alerts/${alertId}/reviews`,
      body,
    );
  }
}
