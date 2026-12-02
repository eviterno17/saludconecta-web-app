import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Establishment,
  ProvenanceDetail,
} from '../../../../core/models/clinical.models';
import {
  AssistantAnswer,
  AssistantQuestionRequest,
  ClinicalDocument,
  ClinicalDocumentType,
  ClinicalSummary,
  DocumentPage,
  GlossaryEntry,
  HistoryFilter,
  HistoryPage,
  ObservationFilter,
  ObservationPage,
  ObservationSeries,
  PatientAuthorizationStatus,
  ReferenceItem,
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
  getDocuments(
    patientId: string,
    type?: ClinicalDocumentType,
    page?: number,
    size?: number,
  ): Observable<DocumentPage>;
  getDocument(patientId: string, documentId: string): Observable<ClinicalDocument>;
  getDocumentContent(patientId: string, documentId: string): Observable<Blob>;
  getReferences(patientId: string): Observable<ReferenceItem[]>;
  getCounterReference(
    patientId: string,
    referenceId: string,
  ): Observable<ClinicalDocument>;
  askAssistant(body: AssistantQuestionRequest): Observable<AssistantAnswer>;
  getGlossary(term?: string): Observable<GlossaryEntry[]>;
}

export const CLINICAL_CONSULTATION_REPOSITORY =
  new InjectionToken<ClinicalConsultationRepository>(
    'CLINICAL_CONSULTATION_REPOSITORY',
  );
