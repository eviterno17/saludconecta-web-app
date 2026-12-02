import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  Establishment,
  ProvenanceDetail,
} from '../models/clinical.models';
import {
  AssistantAnswer,
  AssistantQuestionRequest,
  ClinicalDocument,
  ClinicalDocumentType,
  ClinicalSummary,
  DocumentPage,
  GlossaryEntry,
  HistoryEntry,
  HistoryFilter,
  HistoryPage,
  Observation,
  ObservationFilter,
  ObservationPage,
  ObservationSeries,
  PatientAuthorizationStatus,
  ReferenceItem,
} from '../../features/professional/patient/data/clinical-consultation.models';
import { ClinicalConsultationRepository } from '../../features/professional/patient/data/clinical-consultation.repository';

@Injectable()
export class MockClinicalConsultationRepository
  implements ClinicalConsultationRepository
{
  private readonly summaryByPatient: Record<string, ClinicalSummary> = {
    '22222222-0000-0000-0000-000000000001': {
      patientId: '22222222-0000-0000-0000-000000000001',
      coverage: {
        status: 'COMPLETE',
        lastUpdatedAt: '2026-12-01T14:00:00Z',
        sources: [
          {
            sourceId: 'fuente-a',
            name: 'C.S. Santa Rosa',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T13:55:00Z',
          },
          {
            sourceId: 'fuente-b',
            name: 'Hospital Regional',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T14:00:00Z',
          },
        ],
      },
      allergies: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'alg-1',
            substance: 'Penicilina',
            criticality: 'HIGH',
            reaction: 'Urticaria severa',
            recordedAt: '2026-08-10T10:00:00Z',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-08-10T10:00:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      conditions: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'cond-1',
            description: 'Diabetes mellitus tipo 2',
            clinicalStatus: 'ACTIVE',
            onsetDate: '2024-05-12',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-10-12T09:15:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      medications: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: 'med-1',
            name: 'Metformina 850 mg',
            dosage: '1 tableta cada 12 horas',
            status: 'ACTIVE',
            effectiveFrom: '2026-09-01',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-09-01T11:30:00Z',
              author: 'Luis Mendoza',
              validationStatus: 'VALIDATED',
            },
          },
        ],
      },
      latestObservations: {
        status: 'AVAILABLE',
        items: [
          {
            recordId: '1348df1a-20dd-4374-b978-fd44723991dc',
            code: '2345-7',
            display: 'Glucosa',
            value: 420,
            unit: 'mg/dL',
            referenceLow: 70,
            referenceHigh: 100,
            interpretation: 'CRITICAL',
            effectiveAt: '2026-11-26T03:10:00Z',
            provenance: {
              sourceId: 'fuente-b',
              establishmentId: '11111111-0000-0000-0000-000000000002',
              establishmentName: 'Hospital Regional',
              recordedAt: '2026-11-26T03:10:00Z',
              author: 'Martín Vega',
              validationStatus: 'VALIDATED',
            },
          },
          {
            recordId: 'obs-hba1c',
            code: '4548-4',
            display: 'Hemoglobina glicosilada (HbA1c)',
            value: 8.2,
            unit: '%',
            referenceLow: 4,
            referenceHigh: 5.7,
            interpretation: 'HIGH',
            effectiveAt: '2026-09-20T09:00:00Z',
            provenance: {
              sourceId: 'fuente-a',
              establishmentId: '11111111-0000-0000-0000-000000000001',
              establishmentName: 'C.S. Santa Rosa',
              recordedAt: '2026-09-20T09:00:00Z',
              author: 'Carmen Torres',
              validationStatus: 'NOT_VALIDATED',
            },
          },
        ],
      },
    },
    '22222222-0000-0000-0000-000000000002': {
      patientId: '22222222-0000-0000-0000-000000000002',
      coverage: {
        status: 'PARTIAL',
        lastUpdatedAt: '2026-12-01T10:00:00Z',
        sources: [
          {
            sourceId: 'fuente-a',
            name: 'C.S. Santa Rosa',
            status: 'RESPONDED',
            lastUpdatedAt: '2026-12-01T10:00:00Z',
          },
          {
            sourceId: 'fuente-b',
            name: 'Hospital Regional',
            status: 'UNAVAILABLE',
            lastUpdatedAt: '2026-12-01T09:45:00Z',
          },
        ],
      },
      allergies: { status: 'NOT_AVAILABLE', items: [] },
      conditions: { status: 'NOT_AVAILABLE', items: [] },
      medications: { status: 'NOT_AVAILABLE', items: [] },
      latestObservations: { status: 'NOT_AUTHORIZED', items: [] },
    },
  };

  private readonly establishmentsData: Establishment[] = [
    {
      establishmentId: '11111111-0000-0000-0000-000000000001',
      name: 'C.S. Santa Rosa',
      level: 'I-3',
      district: 'San Juan de Lurigancho',
    },
    {
      establishmentId: '11111111-0000-0000-0000-000000000002',
      name: 'Hospital Regional',
      level: 'II-2',
      district: 'Cercado',
    },
  ];

  private readonly historyByPatient: Record<string, HistoryEntry[]> = {
    '22222222-0000-0000-0000-000000000001': [
      {
        recordId: 'enc-1',
        date: '2026-11-26T02:45:00Z',
        type: 'EMERGENCY',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000002',
          name: 'Hospital Regional',
        },
        reason: 'Hiperglicemia severa y deshidratación leve',
        practitioner: 'Martín Vega',
        provenance: {
          sourceId: 'fuente-b',
          establishmentId: '11111111-0000-0000-0000-000000000002',
          establishmentName: 'Hospital Regional',
          recordedAt: '2026-11-26T02:45:00Z',
          author: 'Martín Vega',
          validationStatus: 'VALIDATED',
        },
      },
      {
        recordId: 'enc-2',
        date: '2026-10-12T09:15:00Z',
        type: 'OUTPATIENT',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
        reason: 'Control ambulatorio de diabetes mellitus tipo 2',
        practitioner: 'Luis Mendoza',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-10-12T09:15:00Z',
          author: 'Luis Mendoza',
          validationStatus: 'VALIDATED',
        },
      },
      {
        recordId: 'enc-3',
        date: '2026-08-10T10:00:00Z',
        type: 'OUTPATIENT',
        establishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
        reason: 'Evaluación inicial y registro de alergia a penicilina',
        practitioner: 'Luis Mendoza',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-08-10T10:00:00Z',
          author: 'Luis Mendoza',
          validationStatus: 'VALIDATED',
        },
      },
    ],
  };

  private readonly observationsByPatient: Record<string, Observation[]> = {
    '22222222-0000-0000-0000-000000000001': [
      {
        recordId: '1348df1a-20dd-4374-b978-fd44723991dc',
        code: '2345-7',
        display: 'Glucosa',
        value: 420,
        unit: 'mg/dL',
        referenceLow: 70,
        referenceHigh: 100,
        interpretation: 'CRITICAL',
        effectiveAt: '2026-11-26T03:10:00Z',
        provenance: {
          sourceId: 'fuente-b',
          establishmentId: '11111111-0000-0000-0000-000000000002',
          establishmentName: 'Hospital Regional',
          recordedAt: '2026-11-26T03:10:00Z',
          author: 'Martín Vega',
          validationStatus: 'VALIDATED',
        },
      },
      {
        recordId: 'obs-glu-2',
        code: '2345-7',
        display: 'Glucosa',
        value: 168,
        unit: 'mg/dL',
        referenceLow: 70,
        referenceHigh: 100,
        interpretation: 'HIGH',
        effectiveAt: '2026-10-12T08:40:00Z',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-10-12T08:40:00Z',
          author: 'Carmen Torres',
          validationStatus: 'VALIDATED',
        },
      },
      {
        recordId: 'obs-glu-3',
        code: '2345-7',
        display: 'Glucosa',
        value: 132,
        unit: 'mg/dL',
        referenceLow: 70,
        referenceHigh: 100,
        interpretation: 'HIGH',
        effectiveAt: '2026-08-10T08:15:00Z',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-08-10T08:15:00Z',
          author: 'Carmen Torres',
          validationStatus: 'VALIDATED',
        },
      },
      {
        recordId: 'obs-hba1c',
        code: '4548-4',
        display: 'Hemoglobina glicosilada (HbA1c)',
        value: 8.2,
        unit: '%',
        referenceLow: 4,
        referenceHigh: 5.7,
        interpretation: 'HIGH',
        effectiveAt: '2026-09-20T09:00:00Z',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-09-20T09:00:00Z',
          author: 'Carmen Torres',
          validationStatus: 'NOT_VALIDATED',
        },
      },
    ],
  };

  getAuthorizationStatus(
    patientId: string,
  ): Observable<PatientAuthorizationStatus> {
    if (patientId === '22222222-0000-0000-0000-000000000003') {
      return of({
        status: 'EMERGENCY_ACTIVE',
        validUntil: '2026-12-03T12:00:00Z',
      });
    }
    return of({
      status: 'AUTHORIZED',
      validUntil: '2026-12-04T10:00:00Z',
    });
  }

  getSummary(patientId: string): Observable<ClinicalSummary> {
    const found = this.summaryByPatient[patientId];
    if (!found) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 403,
            error: {
              title: 'Sin consentimiento vigente',
              status: 403,
              detail:
                'No cuenta con consentimiento ni acceso de emergencia vigente para este paciente.',
            },
          }),
      );
    }
    return of(found);
  }

  getProvenance(
    patientId: string,
    recordId: string,
  ): Observable<ProvenanceDetail> {
    const summary = this.summaryByPatient[patientId];
    const items = summary
      ? [
          ...summary.allergies.items,
          ...summary.conditions.items,
          ...summary.medications.items,
          ...summary.latestObservations.items,
        ]
      : [];
    const matched = items.find((item) => item.recordId === recordId);
    return of({
      recordId,
      resourceType: 'ClinicalResource',
      provenance: matched?.provenance ?? {
        sourceId: 'fuente-a',
        establishmentId: '11111111-0000-0000-0000-000000000001',
        establishmentName: 'C.S. Santa Rosa',
        recordedAt: '2026-12-01T10:00:00Z',
        author: 'Luis Mendoza',
        validationStatus: 'VALIDATED',
      },
      sourceVersion: '2',
      integratedAt: '2026-12-01T14:02:00Z',
    });
  }

  getHistory(
    patientId: string,
    filter?: HistoryFilter,
  ): Observable<HistoryPage> {
    if (!this.summaryByPatient[patientId]) {
      return this.forbiddenError();
    }
    let items = [...(this.historyByPatient[patientId] ?? [])];
    if (filter?.establishmentId) {
      items = items.filter(
        (e) => e.establishment.establishmentId === filter.establishmentId,
      );
    }
    if (filter?.from) {
      const from = filter.from;
      items = items.filter((e) => e.date.slice(0, 10) >= from);
    }
    if (filter?.to) {
      const to = filter.to;
      items = items.filter((e) => e.date.slice(0, 10) <= to);
    }
    return of({
      status: items.length > 0 ? 'AVAILABLE' : 'NOT_AVAILABLE',
      items,
      page: filter?.page ?? 1,
      size: filter?.size ?? 20,
      total: items.length,
    });
  }

  getObservations(
    patientId: string,
    filter?: ObservationFilter,
  ): Observable<ObservationPage> {
    const summary = this.summaryByPatient[patientId];
    if (!summary) {
      return this.forbiddenError();
    }
    if (summary.latestObservations.status === 'NOT_AUTHORIZED') {
      return of({
        status: 'NOT_AUTHORIZED',
        items: [],
        page: 1,
        size: filter?.size ?? 20,
        total: 0,
      });
    }
    let items = [...(this.observationsByPatient[patientId] ?? [])];
    if (filter?.code) {
      const code = filter.code.toLowerCase();
      items = items.filter(
        (o) =>
          o.code.toLowerCase().includes(code) ||
          o.display.toLowerCase().includes(code),
      );
    }
    if (filter?.from) {
      const from = filter.from;
      items = items.filter((o) => o.effectiveAt.slice(0, 10) >= from);
    }
    if (filter?.to) {
      const to = filter.to;
      items = items.filter((o) => o.effectiveAt.slice(0, 10) <= to);
    }
    return of({
      status: items.length > 0 ? 'AVAILABLE' : 'NOT_AVAILABLE',
      items,
      page: filter?.page ?? 1,
      size: filter?.size ?? 20,
      total: items.length,
    });
  }

  getObservationSeries(
    patientId: string,
    code: string,
  ): Observable<ObservationSeries> {
    const items = (this.observationsByPatient[patientId] ?? [])
      .filter((o) => o.code === code && o.value !== null && o.value !== undefined)
      .sort((a, b) => a.effectiveAt.localeCompare(b.effectiveAt));
    const first = items[0];
    if (!first) {
      return of({
        code,
        display: code,
        unit: '',
        referenceLow: null,
        referenceHigh: null,
        points: [],
      });
    }
    return of({
      code: first.code,
      display: first.display,
      unit: first.unit ?? '',
      referenceLow: first.referenceLow ?? null,
      referenceHigh: first.referenceHigh ?? null,
      points: items.map((o) => ({
        value: o.value ?? 0,
        effectiveAt: o.effectiveAt,
        provenance: o.provenance,
      })),
    });
  }

  private readonly documentsByPatient: Record<string, ClinicalDocument[]> = {
    '22222222-0000-0000-0000-000000000001': [
      {
        documentId: 'doc-1',
        type: 'DISCHARGE_SUMMARY',
        title: 'Epicrisis de emergencia · Hiperglicemia',
        date: '2026-11-26T10:30:00Z',
        contentType: 'application/pdf',
        contentAvailable: true,
        provenance: {
          sourceId: 'fuente-b',
          establishmentId: '11111111-0000-0000-0000-000000000002',
          establishmentName: 'Hospital Regional',
          recordedAt: '2026-11-26T10:30:00Z',
          author: 'Martín Vega',
          validationStatus: 'VALIDATED',
        },
      },
      {
        documentId: 'doc-2',
        type: 'REFERRAL',
        title: 'Hoja de referencia · Endocrinología',
        date: '2026-10-12T10:00:00Z',
        contentType: 'application/pdf',
        contentAvailable: true,
        relatedDocumentId: 'doc-3',
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-10-12T10:00:00Z',
          author: 'Luis Mendoza',
          validationStatus: 'VALIDATED',
        },
      },
      {
        documentId: 'doc-3',
        type: 'COUNTER_REFERRAL',
        title: 'Contrarreferencia · Evaluación por Endocrinología',
        date: '2026-11-05T11:20:00Z',
        contentType: 'application/pdf',
        contentAvailable: true,
        relatedDocumentId: 'doc-2',
        provenance: {
          sourceId: 'fuente-b',
          establishmentId: '11111111-0000-0000-0000-000000000002',
          establishmentName: 'Hospital Regional',
          recordedAt: '2026-11-05T11:20:00Z',
          author: 'Martín Vega',
          validationStatus: 'VALIDATED',
        },
      },
      {
        documentId: 'doc-4',
        type: 'DISCHARGE_SUMMARY',
        title: 'Resumen de atención anterior',
        date: '2026-08-10T10:15:00Z',
        contentType: 'application/pdf',
        contentAvailable: false,
        provenance: {
          sourceId: 'fuente-a',
          establishmentId: '11111111-0000-0000-0000-000000000001',
          establishmentName: 'C.S. Santa Rosa',
          recordedAt: '2026-08-10T10:15:00Z',
          author: 'Luis Mendoza',
          validationStatus: 'VALIDATED',
        },
      },
    ],
  };

  private readonly referencesByPatient: Record<string, ReferenceItem[]> = {
    '22222222-0000-0000-0000-000000000001': [
      {
        referenceId: 'ref-1',
        document: {
          documentId: 'doc-2',
          type: 'REFERRAL',
          title: 'Hoja de referencia · Endocrinología',
          date: '2026-10-12T10:00:00Z',
          contentType: 'application/pdf',
          contentAvailable: true,
          relatedDocumentId: 'doc-3',
          provenance: {
            sourceId: 'fuente-a',
            establishmentId: '11111111-0000-0000-0000-000000000001',
            establishmentName: 'C.S. Santa Rosa',
            recordedAt: '2026-10-12T10:00:00Z',
            author: 'Luis Mendoza',
            validationStatus: 'VALIDATED',
          },
        },
        originEstablishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
        destinationEstablishment: {
          establishmentId: '11111111-0000-0000-0000-000000000002',
          name: 'Hospital Regional',
        },
        reason: 'Evaluación metabólica y ajuste terapéutico de insulina/metformina',
        hasCounterReference: true,
      },
      {
        referenceId: 'ref-2',
        document: {
          documentId: 'doc-2',
          type: 'REFERRAL',
          title: 'Hoja de referencia · Oftalmología',
          date: '2026-11-28T09:00:00Z',
          contentType: 'application/pdf',
          contentAvailable: true,
          provenance: {
            sourceId: 'fuente-a',
            establishmentId: '11111111-0000-0000-0000-000000000001',
            establishmentName: 'C.S. Santa Rosa',
            recordedAt: '2026-11-28T09:00:00Z',
            author: 'Luis Mendoza',
            validationStatus: 'VALIDATED',
          },
        },
        originEstablishment: {
          establishmentId: '11111111-0000-0000-0000-000000000001',
          name: 'C.S. Santa Rosa',
        },
        destinationEstablishment: {
          establishmentId: '11111111-0000-0000-0000-000000000002',
          name: 'Hospital Regional',
        },
        reason: 'Despistaje anual de retinopatía diabética',
        hasCounterReference: false,
      },
    ],
  };

  getEstablishments(): Observable<Establishment[]> {
    return of([...this.establishmentsData]);
  }

  getDocuments(
    patientId: string,
    type?: ClinicalDocumentType,
    page = 1,
    size = 20,
  ): Observable<DocumentPage> {
    if (!this.summaryByPatient[patientId]) {
      return this.forbiddenError();
    }
    let items = [...(this.documentsByPatient[patientId] ?? [])];
    if (type) {
      items = items.filter((d) => d.type === type);
    }
    return of({
      status: items.length > 0 ? 'AVAILABLE' : 'NOT_AVAILABLE',
      items,
      page,
      size,
      total: items.length,
    });
  }

  getDocument(
    patientId: string,
    documentId: string,
  ): Observable<ClinicalDocument> {
    const doc = (this.documentsByPatient[patientId] ?? []).find(
      (d) => d.documentId === documentId,
    );
    if (!doc) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: {
              title: 'Documento no encontrado',
              status: 404,
              detail: 'El documento solicitado no se encuentra disponible.',
            },
          }),
      );
    }
    return of(doc);
  }

  getDocumentContent(patientId: string, documentId: string): Observable<Blob> {
    const doc = (this.documentsByPatient[patientId] ?? []).find(
      (d) => d.documentId === documentId,
    );
    if (!doc || !doc.contentAvailable) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: {
              title: 'Contenido no disponible',
              status: 404,
              detail: 'El contenido binario no está disponible.',
            },
          }),
      );
    }
    return of(
      new Blob(['%PDF-1.4 SaludConecta Mock'], { type: doc.contentType }),
    );
  }

  getReferences(patientId: string): Observable<ReferenceItem[]> {
    if (!this.summaryByPatient[patientId]) {
      return this.forbiddenError();
    }
    return of([...(this.referencesByPatient[patientId] ?? [])]);
  }

  getCounterReference(
    patientId: string,
    referenceId: string,
  ): Observable<ClinicalDocument> {
    const ref = (this.referencesByPatient[patientId] ?? []).find(
      (r) => r.referenceId === referenceId,
    );
    if (!ref || !ref.hasCounterReference) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: {
              title: 'Sin contrarreferencia vinculada',
              status: 404,
              detail:
                'No existe un vínculo explícito de contrarreferencia; esto no implica que la atención no ocurrió.',
            },
          }),
      );
    }
    const linked = (this.documentsByPatient[patientId] ?? []).find(
      (d) =>
        d.documentId === ref.document.relatedDocumentId ||
        d.type === 'COUNTER_REFERRAL',
    );
    if (!linked) {
      return throwError(
        () =>
          new HttpErrorResponse({
            status: 404,
            error: {
              title: 'Contrarreferencia no disponible',
              status: 404,
              detail: 'No se encontró la contrarreferencia.',
            },
          }),
      );
    }
    return of(linked);
  }

  askAssistant(body: AssistantQuestionRequest): Observable<AssistantAnswer> {
    const q = body.question.toLowerCase();
    if (q.includes('receta') || q.includes('diagnost') || q.includes('tratamiento')) {
      return of({
        status: 'OUT_OF_SCOPE',
        answer:
          'No puedo dar diagnósticos ni indicar tratamientos. Puedo resumir y ubicar datos clínicos registrados del paciente.',
        sources: [],
        disclaimer: 'Informa y localiza datos; no da diagnósticos.',
      });
    }
    if (q.includes('alerg')) {
      return of({
        status: 'ANSWERED',
        answer:
          'El expediente registra alergia crítica a Penicilina (urticaria severa), validada en C.S. Santa Rosa.',
        sources: [
          {
            recordId: 'alg-1',
            label: 'Alergia: Penicilina · C.S. Santa Rosa · 10/08/2026',
          },
        ],
        disclaimer: 'Informa y localiza datos; no da diagnósticos.',
      });
    }
    if (q.includes('glucos') || q.includes('azucar') || q.includes('laboratorio')) {
      return of({
        status: 'ANSWERED',
        answer:
          'El último resultado de glucosa registrado es 420 mg/dL (Crítico) en Hospital Regional el 26/11/2026, junto con HbA1c de 8.2 %.',
        sources: [
          {
            recordId: '1348df1a-20dd-4374-b978-fd44723991dc',
            label: 'Glucosa 420 mg/dL · Hospital Regional · 26/11/2026',
          },
          {
            recordId: 'obs-hba1c',
            label: 'HbA1c 8.2 % · C.S. Santa Rosa · 20/09/2026',
          },
        ],
        disclaimer: 'Informa y localiza datos; no da diagnósticos.',
      });
    }
    return of({
      status: 'INSUFFICIENT_DATA',
      answer:
        'No se encontró información suficiente sobre ese punto en las fuentes disponibles actualmente para este paciente.',
      sources: [],
      disclaimer: 'Informa y localiza datos; no da diagnósticos.',
    });
  }

  getGlossary(term?: string): Observable<GlossaryEntry[]> {
    const entries: GlossaryEntry[] = [
      {
        term: 'HbA1c',
        definition:
          'Hemoglobina glicosilada: refleja el promedio de glucosa en sangre durante los últimos 2 a 3 meses.',
        synonyms: ['Hemoglobina A1c', 'Glucosilada'],
      },
      {
        term: 'Epicrisis',
        definition:
          'Resumen clínico emitido al cierre de una hospitalización o atención de emergencia.',
        synonyms: ['Informe de alta'],
      },
      {
        term: 'Contrarreferencia',
        definition:
          'Respuesta clínica que envía el establecimiento receptor al establecimiento que refirió al paciente.',
        synonyms: ['Retorno clínico'],
      },
    ];
    const query = term?.trim().toLowerCase();
    if (!query) {
      return of(entries);
    }
    return of(
      entries.filter(
        (e) =>
          e.term.toLowerCase().includes(query) ||
          e.definition.toLowerCase().includes(query) ||
          (e.synonyms ?? []).some((s) => s.toLowerCase().includes(query)),
      ),
    );
  }

  private forbiddenError(): Observable<never> {
    return throwError(
      () =>
        new HttpErrorResponse({
          status: 403,
          error: {
            title: 'Sin consentimiento vigente',
            status: 403,
            detail:
              'No cuenta con consentimiento ni acceso de emergencia vigente para este paciente.',
          },
        }),
    );
  }
}
