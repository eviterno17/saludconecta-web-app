import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Establishment, PagedResult } from '../../../core/models/clinical.models';
import {
  EmergencyAccessRecord,
  EmergencyReviewStatus,
  ProfessionalAccount,
  ProfessionalFilter,
  RegisterProfessionalRequest,
  ReviewEmergencyAccessBody,
} from './admin.models';

export interface AdminRepository {
  getEstablishments(): Observable<Establishment[]>;
  getProfessionals(
    filter?: ProfessionalFilter,
  ): Observable<PagedResult<ProfessionalAccount>>;
  registerProfessional(
    body: RegisterProfessionalRequest,
  ): Observable<ProfessionalAccount>;
  getProfessional(accountId: string): Observable<ProfessionalAccount>;
  deactivateProfessional(
    accountId: string,
    reason: string,
  ): Observable<ProfessionalAccount>;
  getEmergencyAccesses(
    reviewStatus?: EmergencyReviewStatus | '',
    page?: number,
    size?: number,
  ): Observable<PagedResult<EmergencyAccessRecord>>;
  reviewEmergencyAccess(
    emergencyAccessId: string,
    body: ReviewEmergencyAccessBody,
  ): Observable<EmergencyAccessRecord>;
}

export const ADMIN_REPOSITORY = new InjectionToken<AdminRepository>(
  'ADMIN_REPOSITORY',
);
