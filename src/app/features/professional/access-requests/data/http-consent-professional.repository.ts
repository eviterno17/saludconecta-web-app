import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../../core/config/app-config';
import {
  DocumentType,
  PagedResult,
} from '../../../../core/models/clinical.models';
import {
  AccessRequestItem,
  AccessRequestStatus,
  CreateAccessRequestBody,
  CreateEmergencyAccessBody,
  EmergencyAccessItem,
  PatientSearchResult,
} from './consent-professional.models';
import { ConsentProfessionalRepository } from './consent-professional.repository';

@Injectable()
export class HttpConsentProfessionalRepository
  implements ConsentProfessionalRepository
{
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  searchPatient(
    documentType: DocumentType,
    documentNumber: string,
  ): Observable<PatientSearchResult> {
    const params = new HttpParams()
      .set('documentType', documentType)
      .set('documentNumber', documentNumber.trim());
    return this.http.get<PatientSearchResult>(
      `${this.config.apiBaseUrl}/api/v1/patients/search`,
      { params },
    );
  }

  createAccessRequest(
    body: CreateAccessRequestBody,
  ): Observable<AccessRequestItem> {
    return this.http.post<AccessRequestItem>(
      `${this.config.apiBaseUrl}/api/v1/access-requests`,
      body,
    );
  }

  getSentAccessRequests(
    status?: AccessRequestStatus,
    page = 1,
    size = 20,
  ): Observable<PagedResult<AccessRequestItem>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PagedResult<AccessRequestItem>>(
      `${this.config.apiBaseUrl}/api/v1/access-requests`,
      { params },
    );
  }

  createEmergencyAccess(
    body: CreateEmergencyAccessBody,
  ): Observable<EmergencyAccessItem> {
    return this.http.post<EmergencyAccessItem>(
      `${this.config.apiBaseUrl}/api/v1/emergency-accesses`,
      body,
    );
  }
}
