import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../../../../core/config/app-config';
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

  getHistory(
    patientId: string,
    filter?: HistoryFilter,
  ): Observable<HistoryPage> {
    let params = new HttpParams()
      .set('page', String(filter?.page ?? 1))
      .set('size', String(filter?.size ?? 20));
    if (filter?.from) {
      params = params.set('from', filter.from);
    }
    if (filter?.to) {
      params = params.set('to', filter.to);
    }
    if (filter?.establishmentId) {
      params = params.set('establishmentId', filter.establishmentId);
    }
    return this.http.get<HistoryPage>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/history`,
      { params },
    );
  }

  getObservations(
    patientId: string,
    filter?: ObservationFilter,
  ): Observable<ObservationPage> {
    let params = new HttpParams()
      .set('page', String(filter?.page ?? 1))
      .set('size', String(filter?.size ?? 20));
    if (filter?.code) {
      params = params.set('code', filter.code);
    }
    if (filter?.from) {
      params = params.set('from', filter.from);
    }
    if (filter?.to) {
      params = params.set('to', filter.to);
    }
    return this.http.get<ObservationPage>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/observations`,
      { params },
    );
  }

  getObservationSeries(
    patientId: string,
    code: string,
  ): Observable<ObservationSeries> {
    const params = new HttpParams().set('code', code);
    return this.http.get<ObservationSeries>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/observations/series`,
      { params },
    );
  }

  getEstablishments(): Observable<Establishment[]> {
    return this.http.get<Establishment[]>(
      `${this.config.apiBaseUrl}/api/v1/establishments`,
    );
  }

  getDocuments(
    patientId: string,
    type?: ClinicalDocumentType,
    page = 1,
    size = 20,
  ): Observable<DocumentPage> {
    let params = new HttpParams()
      .set('page', String(page))
      .set('size', String(size));
    if (type) {
      params = params.set('type', type);
    }
    return this.http.get<DocumentPage>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/documents`,
      { params },
    );
  }

  getDocument(
    patientId: string,
    documentId: string,
  ): Observable<ClinicalDocument> {
    return this.http.get<ClinicalDocument>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/documents/${documentId}`,
    );
  }

  getDocumentContent(patientId: string, documentId: string): Observable<Blob> {
    return this.http.get(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/documents/${documentId}/content`,
      { responseType: 'blob' },
    );
  }

  getReferences(patientId: string): Observable<ReferenceItem[]> {
    return this.http.get<ReferenceItem[]>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/references`,
    );
  }

  getCounterReference(
    patientId: string,
    referenceId: string,
  ): Observable<ClinicalDocument> {
    return this.http.get<ClinicalDocument>(
      `${this.config.apiBaseUrl}/api/v1/patients/${patientId}/references/${referenceId}/counter-reference`,
    );
  }

  askAssistant(body: AssistantQuestionRequest): Observable<AssistantAnswer> {
    return this.http.post<AssistantAnswer>(
      `${this.config.apiBaseUrl}/api/v1/clinical-assistant/questions`,
      body,
    );
  }

  getGlossary(term?: string): Observable<GlossaryEntry[]> {
    let params = new HttpParams();
    if (term?.trim()) {
      params = params.set('term', term.trim());
    }
    return this.http.get<GlossaryEntry[]>(
      `${this.config.apiBaseUrl}/api/v1/glossary`,
      { params },
    );
  }
}
