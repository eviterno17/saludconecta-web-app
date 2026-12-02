import {
  Coverage,
  EstablishmentSummary,
  InformationStatus,
  PatientAuthorizationState,
  Provenance,
} from '../../../../core/models/clinical.models';

export interface PatientAuthorizationStatus {
  status: PatientAuthorizationState;
  validUntil?: string | null;
}

export interface Allergy {
  recordId: string;
  provenance: Provenance;
  substance: string;
  code?: string | null;
  criticality?: 'LOW' | 'HIGH' | 'UNABLE_TO_ASSESS' | null;
  reaction?: string | null;
  recordedAt?: string | null;
}

export interface Condition {
  recordId: string;
  provenance: Provenance;
  description: string;
  code?: string | null;
  clinicalStatus?: 'ACTIVE' | 'RESOLVED' | 'INACTIVE' | null;
  onsetDate?: string | null;
}

export interface Medication {
  recordId: string;
  provenance: Provenance;
  name: string;
  code?: string | null;
  dosage?: string | null;
  status?: 'ACTIVE' | 'COMPLETED' | 'STOPPED' | null;
  effectiveFrom?: string | null;
}

export interface Observation {
  recordId: string;
  provenance: Provenance;
  code: string;
  display: string;
  value?: number | null;
  valueText?: string | null;
  unit?: string | null;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  interpretation?: 'NORMAL' | 'LOW' | 'HIGH' | 'CRITICAL' | null;
  effectiveAt: string;
}

export interface CategorySection<T> {
  status: InformationStatus;
  items: T[];
}

export interface ClinicalSummary {
  patientId: string;
  coverage: Coverage;
  allergies: CategorySection<Allergy>;
  conditions: CategorySection<Condition>;
  medications: CategorySection<Medication>;
  latestObservations: CategorySection<Observation>;
}

export type EncounterType = 'OUTPATIENT' | 'EMERGENCY' | 'INPATIENT' | 'OTHER';

export interface HistoryEntry {
  recordId: string;
  provenance: Provenance;
  date: string;
  type: EncounterType;
  establishment: EstablishmentSummary;
  reason?: string | null;
  practitioner?: string | null;
}

export interface HistoryPage {
  status: InformationStatus;
  items: HistoryEntry[];
  page: number;
  size: number;
  total: number;
}

export interface HistoryFilter {
  from?: string;
  to?: string;
  establishmentId?: string;
  page?: number;
  size?: number;
}

export interface ObservationPage {
  status: InformationStatus;
  items: Observation[];
  page: number;
  size: number;
  total: number;
}

export interface ObservationFilter {
  code?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
}

export interface ObservationSeriesPoint {
  value: number;
  effectiveAt: string;
  provenance: Provenance;
}

export interface ObservationSeries {
  code: string;
  display: string;
  unit: string;
  referenceLow?: number | null;
  referenceHigh?: number | null;
  points: ObservationSeriesPoint[];
}

export type ClinicalDocumentType =
  | 'DISCHARGE_SUMMARY'
  | 'REFERRAL'
  | 'COUNTER_REFERRAL';

export interface ClinicalDocument {
  documentId: string;
  type: ClinicalDocumentType;
  title: string;
  date: string;
  provenance: Provenance;
  contentType: string;
  contentAvailable: boolean;
  relatedDocumentId?: string | null;
}

export interface DocumentPage {
  status: InformationStatus;
  items: ClinicalDocument[];
  page: number;
  size: number;
  total: number;
}

export interface ReferenceItem {
  referenceId: string;
  document: ClinicalDocument;
  originEstablishment: EstablishmentSummary;
  destinationEstablishment?: EstablishmentSummary | null;
  reason?: string | null;
  hasCounterReference: boolean;
}

export type AssistantAnswerStatus =
  | 'ANSWERED'
  | 'INSUFFICIENT_DATA'
  | 'OUT_OF_SCOPE';

export interface AssistantQuestionRequest {
  question: string;
  patientId?: string;
  contextRecordId?: string | null;
}

export interface AssistantSourceRef {
  recordId: string;
  label: string;
}

export interface AssistantAnswer {
  status: AssistantAnswerStatus;
  answer: string;
  sources: AssistantSourceRef[];
  disclaimer?: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
  synonyms?: string[];
}
