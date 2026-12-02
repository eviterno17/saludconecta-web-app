import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { ProvenanceDetail } from '../../../../core/models/clinical.models';
import {
  ClinicalSummary,
  PatientAuthorizationStatus,
} from './clinical-consultation.models';
import { ClinicalConsultationRepository } from './clinical-consultation.repository';

@Injectable()
export class HttpClinicalConsultationRepository
  implements ClinicalConsultationRepository
{
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getAuthorizationStatus(
    patientId: string,
  ): Observable<PatientAuthorizationStatus> {
    return this.http.get<PatientAuthorizationStatus>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/authorization-status`,
    );
  }

  getSummary(patientId: string): Observable<ClinicalSummary> {
    return this.http.get<ClinicalSummary>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/summary`,
    );
  }

  getProvenance(
    patientId: string,
    recordId: string,
  ): Observable<ProvenanceDetail> {
    return this.http.get<ProvenanceDetail>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/clinical-records/${recordId}/provenance`,
    );
  }
}
