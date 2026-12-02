import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import {
  IntegrationRepository,
  IntegrationRun,
  IntegrationStatus,
  SourceResult,
} from '../../features/professional/patient/sources/data/integration.repository';

@Injectable()
export class MockIntegrationRepository implements IntegrationRepository {
  private pollCounts = new Map<string, number>();

  getPatientIntegrationStatus(patientId: string): Observable<IntegrationStatus> {
    if (patientId === '22222222-0000-0000-0000-000000000002') {
      return of({
        patientId,
        lastRunId: 'run-partial-1',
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
      });
    }

    return of({
      patientId,
      lastRunId: 'run-1',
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
    });
  }

  triggerIntegrationRun(patientId: string): Observable<IntegrationRun> {
    const runId = `run-live-${Date.now()}`;
    this.pollCounts.set(runId, 0);
    return of({
      runId,
      patientId,
      trigger: 'MANUAL',
      status: 'RUNNING',
      coverage: 'PARTIAL',
      startedAt: new Date().toISOString(),
      finishedAt: null,
    });
  }

  getIntegrationRun(runId: string): Observable<IntegrationRun> {
    const count = (this.pollCounts.get(runId) ?? 0) + 1;
    this.pollCounts.set(runId, count);
    const completed = count >= 2 || runId === 'run-1' || runId === 'run-partial-1';
    return of({
      runId,
      patientId: '22222222-0000-0000-0000-000000000001',
      trigger: 'MANUAL',
      status: completed ? 'COMPLETED' : 'RUNNING',
      coverage: runId === 'run-partial-1' ? 'PARTIAL' : 'COMPLETE',
      startedAt: '2026-12-01T13:59:00Z',
      finishedAt: completed ? '2026-12-01T14:00:00Z' : null,
    });
  }

  getIntegrationRunSources(runId: string): Observable<SourceResult[]> {
    if (runId === 'run-partial-1') {
      return of([
        {
          sourceId: 'fuente-a',
          name: 'C.S. Santa Rosa',
          status: 'RESPONDED',
          resourceCount: 4,
          finishedAt: '2026-12-01T10:00:00Z',
          errorCode: null,
        },
        {
          sourceId: 'fuente-b',
          name: 'Hospital Regional',
          status: 'UNAVAILABLE',
          resourceCount: 0,
          finishedAt: '2026-12-01T10:00:00Z',
          errorCode: 'FHIR_TIMEOUT',
        },
      ]);
    }

    return of([
      {
        sourceId: 'fuente-a',
        name: 'C.S. Santa Rosa',
        status: 'RESPONDED',
        resourceCount: 9,
        finishedAt: '2026-12-01T13:55:00Z',
        errorCode: null,
      },
      {
        sourceId: 'fuente-b',
        name: 'Hospital Regional',
        status: 'RESPONDED',
        resourceCount: 6,
        finishedAt: '2026-12-01T14:00:00Z',
        errorCode: null,
      },
    ]);
  }
}
