import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../core/config/app-config';
import { Establishment, PagedResult } from '../../../core/models/clinical.models';
import {
  EmergencyAccessRecord,
  EmergencyReviewStatus,
  ProfessionalAccount,
  ProfessionalFilter,
  RegisterProfessionalRequest,
  ReviewEmergencyAccessBody,
} from './admin.models';
import { AdminRepository } from './admin.repository';

@Injectable()
export class HttpAdminRepository implements AdminRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(APP_CONFIG);

  getEstablishments(): Observable<Establishment[]> {
    return this.http.get<Establishment[]>(
      `${this.config.apiBaseUrl}/api/v1/establishments`,
    );
  }

  getProfessionals(
    filter?: ProfessionalFilter,
  ): Observable<PagedResult<ProfessionalAccount>> {
    let params = new HttpParams()
      .set('page', String(filter?.page ?? 1))
      .set('size', String(filter?.size ?? 20));
    if (filter?.document) {
      params = params.set('document', filter.document);
    }
    if (filter?.establishmentId) {
      params = params.set('establishmentId', filter.establishmentId);
    }
    if (filter?.profession) {
      params = params.set('profession', filter.profession);
    }
    if (filter?.status) {
      params = params.set('status', filter.status);
    }
    return this.http.get<PagedResult<ProfessionalAccount>>(
      `${this.config.apiBaseUrl}/api/v1/professional-accounts`,
      { params },
    );
  }

  registerProfessional(
    body: RegisterProfessionalRequest,
  ): Observable<ProfessionalAccount> {
    return this.http.post<ProfessionalAccount>(
      `${this.config.apiBaseUrl}/api/v1/professional-accounts`,
      body,
    );
  }

  getProfessional(accountId: string): Observable<ProfessionalAccount> {
    return this.http.get<ProfessionalAccount>(
      `${this.config.apiBaseUrl}/api/v1/professional-accounts/${accountId}`,
    );
  }

  deactivateProfessional(
    accountId: string,
    reason: string,
  ): Observable<ProfessionalAccount> {
    return this.http.patch<ProfessionalAccount>(
      `${this.config.apiBaseUrl}/api/v1/professional-accounts/${accountId}/deactivation`,
      { reason },
    );
  }

  getEmergencyAccesses(
    reviewStatus?: EmergencyReviewStatus | '',
    page = 1,
    size = 20,
  ): Observable<PagedResult<EmergencyAccessRecord>> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (reviewStatus) {
      params = params.set('reviewStatus', reviewStatus);
    }
    return this.http.get<PagedResult<EmergencyAccessRecord>>(
      `${this.config.apiBaseUrl}/api/v1/emergency-accesses`,
      { params },
    );
  }

  reviewEmergencyAccess(
    emergencyAccessId: string,
    body: ReviewEmergencyAccessBody,
  ): Observable<EmergencyAccessRecord> {
    return this.http.post<EmergencyAccessRecord>(
      `${this.config.apiBaseUrl}/api/v1/emergency-accesses/${emergencyAccessId}/review`,
      body,
    );
  }
}
