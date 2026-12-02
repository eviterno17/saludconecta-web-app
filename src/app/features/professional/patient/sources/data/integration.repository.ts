import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { Coverage, CoverageStatus } from '../../../../../core/models/clinical.models';

export type IntegrationRunTrigger =
  | 'MANUAL'
  | 'CONSENT_GRANTED'
  | 'EMERGENCY'
  | 'SCHEDULED';

export type IntegrationRunStatus = 'RUNNING' | 'COMPLETED' | 'FAILED';

export type SourceResultStatus = 'RESPONDED' | 'UNAVAILABLE' | 'ERROR';

export interface IntegrationRun {
  runId: string;
  patientId: string;
  trigger: IntegrationRunTrigger;
  status: IntegrationRunStatus;
  coverage: CoverageStatus;
  startedAt: string;
  finishedAt?: string | null;
}

export interface SourceResult {
  sourceId: string;
  name: string;
  status: SourceResultStatus;
  resourceCount?: number;
  finishedAt?: string | null;
  errorCode?: string | null;
}

export interface IntegrationStatus {
  patientId: string;
  lastRunId?: string | null;
  coverage: Coverage;
}

export interface IntegrationRepository {
  getPatientIntegrationStatus(patientId: string): Observable<IntegrationStatus>;
  triggerIntegrationRun(patientId: string): Observable<IntegrationRun>;
  getIntegrationRun(runId: string): Observable<IntegrationRun>;
  getIntegrationRunSources(runId: string): Observable<SourceResult[]>;
}

export const INTEGRATION_REPOSITORY =
  new InjectionToken<IntegrationRepository>('INTEGRATION_REPOSITORY');
