import { Injectable, inject, signal } from '@angular/core';
import { TokenSessionStorage } from '../../../core/auth/token-session.storage';
import { PatientSearchResult } from '../access-requests/data/consent-professional.models';

export interface RecentPatientEntry {
  patientId: string;
  fullName: string;
  maskedDocument: string;
  age?: number | null;
  consultedAt: string;
}

@Injectable({ providedIn: 'root' })
export class RecentPatientsStore {
  private readonly sessionStorage = inject(TokenSessionStorage);
  private readonly itemsSignal = signal<RecentPatientEntry[]>([]);

  readonly items = this.itemsSignal.asReadonly();

  constructor() {
    this.sessionStorage.registerSessionClearHook(() => this.clear());
  }

  recordFromSearch(patient: PatientSearchResult): void {
    if (!patient.patientId || !patient.fullName) {
      return;
    }
    const entry: RecentPatientEntry = {
      patientId: patient.patientId,
      fullName: patient.fullName,
      maskedDocument: patient.maskedDocument ?? '****',
      age: patient.age ?? null,
      consultedAt: new Date().toISOString(),
    };
    this.itemsSignal.update((current) => {
      const filtered = current.filter((p) => p.patientId !== entry.patientId);
      return [entry, ...filtered].slice(0, 10);
    });
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}
