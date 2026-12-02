import {
  ClinicalCategory,
  PatientAuthorizationState,
  PersonSummary,
} from '../../../../core/models/clinical.models';

export interface PatientSearchResult {
  found: boolean;
  patientId?: string | null;
  fullName?: string | null;
  maskedDocument?: string | null;
  age?: number | null;
  hasAccount: boolean;
  authorization?: PatientAuthorizationState | null;
  authorizationValidUntil?: string | null;
}

export type AccessPurpose = 'CONSULTATION' | 'REFERRAL';
export type AccessRequestStatus = 'PENDING' | 'GRANTED' | 'DENIED';
export type EmergencyReason =
  | 'UNCONSCIOUS_PATIENT'
  | 'LIFE_THREATENING'
  | 'UNABLE_TO_CONSENT'
  | 'OTHER';

export interface CreateAccessRequestBody {
  patientId: string;
  purpose: AccessPurpose;
  scope: ClinicalCategory[];
  validityHours: number;
  justification: string;
}

export interface AccessRequestItem {
  requestId: string;
  patient: PersonSummary;
  professional: PersonSummary;
  purpose: AccessPurpose;
  scope: ClinicalCategory[];
  validityHours: number;
  justification: string;
  status: AccessRequestStatus;
  createdAt: string;
  decidedAt?: string | null;
  consentId?: string | null;
}

export interface CreateEmergencyAccessBody {
  patientId: string;
  reason: EmergencyReason;
  justification: string;
  password: string;
}

export interface EmergencyAccessItem {
  emergencyAccessId: string;
  patient: PersonSummary;
  professional: PersonSummary;
  reason: EmergencyReason;
  justification: string;
  startsAt: string;
  endsAt: string;
  scope: ClinicalCategory[];
  reviewStatus: 'PENDING' | 'JUSTIFIED' | 'NOT_JUSTIFIED';
  reviewedBy?: PersonSummary | null;
  reviewObservation?: string | null;
}
