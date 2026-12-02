import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Establishment,
  ProvenanceDetail,
} from '../../../../core/models/clinical.models';
import {
  ClinicalSummary,
  HistoryFilter,
  HistoryPage,
  ObservationFilter,
  ObservationPage,
  ObservationSeries,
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
  getHistory(patientId: string, filter?: HistoryFilter): Observable<HistoryPage>;
  getObservations(
    patientId: string,
    filter?: ObservationFilter,
  ): Observable<ObservationPage>;
  getObservationSeries(
    patientId: string,
    code: string,
  ): Observable<ObservationSeries>;
  getEstablishments(): Observable<Establishment[]>;
}

export const CLINICAL_CONSULTATION_REPOSITORY =
  new InjectionToken<ClinicalConsultationRepository>(
    'CLINICAL_CONSULTATION_REPOSITORY',
  );
