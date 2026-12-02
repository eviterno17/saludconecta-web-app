import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { TokenSessionStorage } from '../../../../core/auth/token-session.storage';
import { parseApiError } from '../../../../core/http/api-error';
import { PatientHeaderData } from '../../../../core/models/clinical.models';
import { ALERTS_REPOSITORY, ClinicalAlert } from '../alerts/data/alerts.repository';
import {
  ClinicalSummary,
  PatientAuthorizationStatus,
} from '../data/clinical-consultation.models';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';

export interface KnownPatientIdentity {
  fullName: string;
  maskedDocument: string;
  age?: number | null;
}

@Injectable({ providedIn: 'root' })
export class PatientContextStore {
  private readonly consultationRepo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  private readonly alertsRepo = inject(ALERTS_REPOSITORY);
  private readonly sessionStorage = inject(TokenSessionStorage);

  private readonly identities = new Map<string, KnownPatientIdentity>([
    [
      '22222222-0000-0000-0000-000000000001',
      { fullName: 'Rosa Huamán', maskedDocument: '****0001', age: 52 },
    ],
    [
      '22222222-0000-0000-0000-000000000002',
      { fullName: 'Pedro Quispe', maskedDocument: '****0002', age: 44 },
    ],
    [
      '22222222-0000-0000-0000-000000000003',
      { fullName: 'Jorge Quispe', maskedDocument: '****0003', age: 61 },
    ],
  ]);

  private readonly patientIdSignal = signal<string>('');
  private readonly authStatusSignal =
    signal<PatientAuthorizationStatus | null>(null);
  private readonly summarySignal = signal<ClinicalSummary | null>(null);
  private readonly highNewAlertsSignal = signal<ClinicalAlert[]>([]);
  private readonly newAlertsCountSignal = signal<number>(0);
  private readonly loadingSignal = signal<boolean>(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly errorStatusSignal = signal<number | null>(null);
  private readonly provenanceRecordIdSignal = signal<string | null>(null);
  private readonly assistantOpenSignal = signal<boolean>(false);

  readonly patientId = this.patientIdSignal.asReadonly();
  readonly authStatus = this.authStatusSignal.asReadonly();
  readonly summary = this.summarySignal.asReadonly();
  readonly highNewAlerts = this.highNewAlertsSignal.asReadonly();
  readonly newAlertsCount = this.newAlertsCountSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly errorStatus = this.errorStatusSignal.asReadonly();
  readonly provenanceRecordId = this.provenanceRecordIdSignal.asReadonly();
  readonly assistantOpen = this.assistantOpenSignal.asReadonly();

  readonly headerData = computed<PatientHeaderData | null>(() => {
    const id = this.patientIdSignal();
    if (!id) {
      return null;
    }
    const known = this.identities.get(id);
    const auth = this.authStatusSignal();
    const summary = this.summarySignal();

    const allergiesSummary = summary?.allergies.items.map(
      (item) => item.substance,
    );

    return {
      patientId: id,
      fullName: known?.fullName ?? `Paciente (${id.slice(0, 8)})`,
      maskedDocument: known?.maskedDocument ?? '****',
      age: known?.age ?? null,
      authorization: auth?.status ?? 'NONE',
      authorizationValidUntil: auth?.validUntil ?? null,
      allergiesSummary,
      allergiesStatus: summary?.allergies.status ?? 'NOT_AVAILABLE',
    };
  });

  constructor() {
    this.sessionStorage.registerSessionClearHook(() => this.reset());
  }

  registerIdentity(patientId: string, identity: KnownPatientIdentity): void {
    this.identities.set(patientId, identity);
  }

  async load(patientId: string): Promise<void> {
    this.patientIdSignal.set(patientId);
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    this.errorStatusSignal.set(null);

    try {
      const auth = await firstValueFrom(
        this.consultationRepo.getAuthorizationStatus(patientId),
      );
      this.authStatusSignal.set(auth);
    } catch {
      this.authStatusSignal.set({ status: 'NONE', validUntil: null });
    }

    try {
      const [summary, alertsRes] = await Promise.all([
        firstValueFrom(this.consultationRepo.getSummary(patientId)),
        firstValueFrom(
          this.alertsRepo.getPatientAlerts(patientId, { status: 'NEW' }),
        ).catch(() => ({ items: [] as ClinicalAlert[], message: null })),
      ]);
      this.summarySignal.set(summary);
      this.newAlertsCountSignal.set(alertsRes.items.length);
      this.highNewAlertsSignal.set(
        alertsRes.items.filter((a) => a.priority === 'HIGH'),
      );
    } catch (error) {
      const parsed = parseApiError(error);
      this.summarySignal.set(null);
      this.errorSignal.set(parsed.message);
      this.errorStatusSignal.set(parsed.status);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  updateNewAlertsFromList(alerts: ClinicalAlert[]): void {
    const newAlerts = alerts.filter((a) => a.status === 'NEW');
    this.newAlertsCountSignal.set(newAlerts.length);
    this.highNewAlertsSignal.set(
      newAlerts.filter((a) => a.priority === 'HIGH'),
    );
  }

  openProvenance(recordId: string): void {
    this.provenanceRecordIdSignal.set(recordId);
  }

  closeProvenance(): void {
    this.provenanceRecordIdSignal.set(null);
  }

  openAssistant(): void {
    this.assistantOpenSignal.set(true);
  }

  closeAssistant(): void {
    this.assistantOpenSignal.set(false);
  }

  reset(): void {
    this.patientIdSignal.set('');
    this.authStatusSignal.set(null);
    this.summarySignal.set(null);
    this.highNewAlertsSignal.set([]);
    this.newAlertsCountSignal.set(0);
    this.errorSignal.set(null);
    this.errorStatusSignal.set(null);
    this.provenanceRecordIdSignal.set(null);
    this.assistantOpenSignal.set(false);
  }
}
