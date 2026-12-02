export type DocumentType = 'DNI' | 'CE' | 'PASSPORT';

export type UserRole = 'PATIENT' | 'PROFESSIONAL' | 'ADMIN';

export type ClinicalCategory =
  | 'ALLERGIES'
  | 'CONDITIONS'
  | 'MEDICATIONS'
  | 'OBSERVATIONS'
  | 'ENCOUNTERS'
  | 'DOCUMENTS';

export type InformationStatus =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'NOT_AVAILABLE'
  | 'NOT_AUTHORIZED';

export type ValidationStatus = 'VALIDATED' | 'NOT_VALIDATED' | 'UNKNOWN';

export type CoverageStatus = 'COMPLETE' | 'PARTIAL' | 'NONE';

export type SourceCoverageStatus =
  | 'RESPONDED'
  | 'UNAVAILABLE'
  | 'ERROR'
  | 'UPDATING';

export interface Provenance {
  sourceId: string;
  establishmentId?: string;
  establishmentName: string;
  recordedAt?: string | null;
  author?: string | null;
  validationStatus?: ValidationStatus;
}

export interface ProvenanceDetail {
  recordId: string;
  resourceType: string;
  provenance: Provenance;
  sourceVersion: string;
  integratedAt: string;
}

export interface SourceCoverage {
  sourceId: string;
  name: string;
  status: SourceCoverageStatus;
  lastUpdatedAt?: string | null;
}

export interface Coverage {
  status: CoverageStatus;
  lastUpdatedAt?: string | null;
  sources: SourceCoverage[];
}

export interface EstablishmentSummary {
  establishmentId: string;
  name: string;
}

export interface Establishment {
  establishmentId: string;
  name: string;
  level: string;
  district?: string;
}

export interface PersonSummary {
  id: string;
  fullName: string;
  establishment?: EstablishmentSummary | null;
  profession?: string | null;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

export type PatientAuthorizationState =
  | 'AUTHORIZED'
  | 'PENDING'
  | 'NONE'
  | 'EMERGENCY_ACTIVE';

export interface PatientHeaderData {
  patientId: string;
  fullName: string;
  maskedDocument: string;
  age?: number | null;
  authorization: PatientAuthorizationState;
  authorizationValidUntil?: string | null;
  allergiesSummary?: string[] | null;
  allergiesStatus?: InformationStatus;
}
