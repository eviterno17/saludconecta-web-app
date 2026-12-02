import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ProvenanceDetail } from '../../../../core/models/clinical.models';
import {
  ClinicalSummary,
  PatientAuthorizationStatus,
} from './clinical-consultation.models';

export interface ClinicalConsultationRepository {
  getAuthorizationStatus(
    patientId: string,
  ): Observable<PatientAuthorizationStatus>;
  getSummary(patientId: string): Observable<ClinicalSummary>;
  getProvenance(
    patientId: string,
    recordId: string,
  ): Observable<ProvenanceDetail>;
}

export const CLINICAL_CONSULTATION_REPOSITORY =
  new InjectionToken<ClinicalConsultationRepository>(
    'CLINICAL_CONSULTATION_REPOSITORY',
  );
