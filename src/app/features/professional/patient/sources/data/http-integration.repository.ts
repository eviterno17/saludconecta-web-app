import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../../../core/config/app-config';
import {
  IntegrationRepository,
  IntegrationRun,
  IntegrationStatus,
  SourceResult,
} from './integration.repository';

@Injectable()
export class HttpIntegrationRepository implements IntegrationRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getPatientIntegrationStatus(patientId: string): Observable<IntegrationStatus> {
    return this.http.get<IntegrationStatus>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/integration-status`,
    );
  }

  triggerIntegrationRun(patientId: string): Observable<IntegrationRun> {
    return this.http.post<IntegrationRun>(
      `${this.config.apiBaseUrl}/api/v1/integration-runs`,
      { patientId },
    );
  }

  getIntegrationRun(runId: string): Observable<IntegrationRun> {
    return this.http.get<IntegrationRun>(
      `${this.config.apiBaseUrl}/api/v1/integration-runs/${runId}`,
    );
  }

  getIntegrationRunSources(runId: string): Observable<SourceResult[]> {
    return this.http.get<SourceResult[]>(
      `${this.config.apiBaseUrl}/api/v1/integration-runs/${runId}/sources`,
    );
  }
}
