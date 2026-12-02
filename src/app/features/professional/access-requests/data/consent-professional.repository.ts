import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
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

export interface ConsentProfessionalRepository {
  searchPatient(
    documentType: DocumentType,
    documentNumber: string,
  ): Observable<PatientSearchResult>;
  createAccessRequest(
    body: CreateAccessRequestBody,
  ): Observable<AccessRequestItem>;
  getSentAccessRequests(
    status?: AccessRequestStatus,
    page?: number,
    size?: number,
  ): Observable<PagedResult<AccessRequestItem>>;
  createEmergencyAccess(
    body: CreateEmergencyAccessBody,
  ): Observable<EmergencyAccessItem>;
}

export const CONSENT_PROFESSIONAL_REPOSITORY =
  new InjectionToken<ConsentProfessionalRepository>(
    'CONSENT_PROFESSIONAL_REPOSITORY',
  );
