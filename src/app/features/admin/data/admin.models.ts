import {
  ClinicalCategory,
  DocumentType,
  EstablishmentSummary,
  PersonSummary,
} from '../../../core/models/clinical.models';

export type ProfessionType =
  | 'PHYSICIAN'
  | 'NURSE'
  | 'OBSTETRICIAN'
  | 'DENTIST'
  | 'PSYCHOLOGIST'
  | 'NUTRITIONIST'
  | 'OTHER';

export type AccountStatus = 'ACTIVE' | 'LOCKED' | 'INACTIVE';

export interface ProfessionalAccount {
  accountId: string;
  fullName: string;
  documentNumber: string;
  email: string;
  profession: string;
  establishment: EstablishmentSummary;
  status: AccountStatus;
  createdAt?: string;
}

export interface RegisterProfessionalRequest {
  documentType: DocumentType;
  documentNumber: string;
  firstNames: string;
  lastNames: string;
  email: string;
  profession: ProfessionType;
  establishmentId: string;
  temporaryPassword: string;
}

export interface ProfessionalFilter {
  document?: string;
  establishmentId?: string;
  profession?: string;
  status?: AccountStatus | '';
  page?: number;
  size?: number;
}

export type EmergencyReviewStatus = 'PENDING' | 'JUSTIFIED' | 'NOT_JUSTIFIED';

export type EmergencyReviewDecision = 'JUSTIFIED' | 'NOT_JUSTIFIED';

export interface EmergencyAccessRecord {
  emergencyAccessId: string;
  patient: PersonSummary;
  professional: PersonSummary;
  reason: string;
  justification: string;
  startsAt: string;
  endsAt: string;
  scope: ClinicalCategory[];
  reviewStatus: EmergencyReviewStatus;
  reviewedBy?: PersonSummary | null;
  reviewObservation?: string | null;
}

export interface ReviewEmergencyAccessBody {
  decision: EmergencyReviewDecision;
  observation: string;
}
