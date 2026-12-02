import {
  Coverage,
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
