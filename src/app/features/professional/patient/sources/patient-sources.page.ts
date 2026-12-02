import { CommonModule } from '@angular/common';
import {
  Component,
  NgZone,
  OnDestroy,
  effect,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScCoverageBannerComponent,
  ScDataTableComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScTableColumn,
  ScToastService,
} from '../../../../shared/ui';
import { PatientContextStore } from '../shell/patient-context.store';
import {
  INTEGRATION_REPOSITORY,
  IntegrationRun,
  IntegrationStatus,
  SourceResult,
} from './data/integration.repository';

@Component({
  selector: 'app-patient-sources-page',
  imports: [
    CommonModule,
    ScDateTimePipe,
    ScButtonComponent,
    ScCoverageBannerComponent,
    ScDataTableComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-5">
      <section class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-sm">
        <div>
          <h2 class="text-base font-semibold text-ink">
            Fuentes FHIR y cobertura de integración
          </h2>
          <p class="text-xs text-text-muted">
            Estado de respuesta por establecimiento y última actualización clínica.
          </p>
        </div>

        <sc-button
          variant="primary"
          icon="sync"
          [loading]="triggering() || activeRun()?.status === 'RUNNING'"
          (clicked)="triggerSync()"
        >
          Actualizar fuentes FHIR
        </sc-button>
      </section>

      @if (activeRun(); as run) {
        <div
          class="flex flex-wrap items-center justify-between gap-2 rounded-control border px-4 py-3 text-sm"
          [ngClass]="run.status === 'RUNNING' ? 'border-info bg-info-bg text-info' : run.status === 'FAILED' ? 'border-critical bg-critical-bg text-critical' : 'border-success bg-success-bg text-success'"
        >
          <div class="flex items-center gap-2">
            <span class="material-symbols-rounded text-[20px]" aria-hidden="true">
              {{ run.status === 'RUNNING' ? 'sync' : run.status === 'FAILED' ? 'error' : 'check_circle' }}
            </span>
            <span>
              Ejecución {{ run.status === 'RUNNING' ? 'en curso' : run.status === 'COMPLETED' ? 'completada' : 'con errores' }}
              (Cobertura: {{ run.coverage }})
            </span>
          </div>
          <span class="text-xs">Iniciada {{ run.startedAt | scDateTime }}</span>
        </div>
      }

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="load()"></sc-error-state>
      } @else {
        @if (status(); as currentStatus) {
          <sc-coverage-banner
            [coverage]="currentStatus.coverage"
            (viewSources)="triggerSync()"
          ></sc-coverage-banner>
        }

        @if (sources().length === 0) {
          <sc-empty-state
            icon="dns"
            title="Sin detalle de fuentes registrado"
            message="Presione Actualizar fuentes FHIR para consultar los establecimientos conectados."
          ></sc-empty-state>
        } @else {
          <sc-data-table [columns]="columns" [rows]="sources()">
            <ng-template #scRow let-row>
              <td class="px-4 py-3 font-medium text-ink">
                {{ row.name }}
              </td>
              <td class="px-4 py-3">
                <sc-status-chip [status]="row.status"></sc-status-chip>
              </td>
              <td class="px-4 py-3 text-right font-mono text-sm text-ink sc-tabular">
                {{ row.resourceCount ?? '—' }}
              </td>
              <td class="px-4 py-3 text-xs text-text-muted">
                @if (row.finishedAt) {
                  {{ row.finishedAt | scDateTime }}
                } @else {
                  —
                }
              </td>
              <td class="px-4 py-3 font-mono text-xs text-warning">
                {{ row.errorCode || '—' }}
              </td>
            </ng-template>
          </sc-data-table>
        }
      }
    </div>
  `,
})
export class PatientSourcesPageComponent implements OnDestroy {
  private readonly repo = inject(INTEGRATION_REPOSITORY);
  private readonly ngZone = inject(NgZone);
  private readonly toast = inject(ScToastService);
  readonly contextStore = inject(PatientContextStore);
  readonly strings = APP_STRINGS;

  readonly status = signal<IntegrationStatus | null>(null);
  readonly sources = signal<SourceResult[]>([]);
  readonly activeRun = signal<IntegrationRun | null>(null);
  readonly loading = signal(false);
  readonly triggering = signal(false);
  readonly error = signal<string | null>(null);

  readonly columns: ScTableColumn<SourceResult>[] = [
    { key: 'name', header: 'Establecimiento' },
    { key: 'status', header: 'Estado' },
    { key: 'resourceCount', header: 'Recursos', alignRight: true, numeric: true },
    { key: 'finishedAt', header: 'Última respuesta' },
    { key: 'errorCode', header: 'Código de incidencia' },
  ];

  private loadedPatientId = '';
  private pollHandle: number | null = null;

  constructor() {
    effect(() => {
      const id = this.contextStore.patientId();
      if (id && id !== this.loadedPatientId) {
        this.loadedPatientId = id;
        this.stopPolling();
        void this.load();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  async load(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const st = await firstValueFrom(
        this.repo.getPatientIntegrationStatus(patientId),
      );
      this.status.set(st);
      if (st.lastRunId) {
        const srcs = await firstValueFrom(
          this.repo.getIntegrationRunSources(st.lastRunId),
        ).catch(() => [] as SourceResult[]);
        this.sources.set(srcs);
      } else {
        this.sources.set(
          st.coverage.sources.map((s) => ({
            sourceId: s.sourceId,
            name: s.name,
            status: s.status === 'RESPONDED' ? 'RESPONDED' : 'UNAVAILABLE',
            finishedAt: s.lastUpdatedAt,
          })),
        );
      }
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async triggerSync(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId || this.triggering()) {
      return;
    }
    this.triggering.set(true);
    try {
      const run = await firstValueFrom(
        this.repo.triggerIntegrationRun(patientId),
      );
      this.activeRun.set(run);
      await this.pollRunOnce(run.runId);
      if (this.activeRun()?.status === 'RUNNING') {
        this.startPolling(run.runId);
      }
    } catch (err) {
      const parsed = parseApiError(err);
      if (parsed.status === 409) {
        this.toast.show(
          'Ya existe una actualización de fuentes en curso para este paciente.',
          'info',
        );
      } else {
        this.toast.show(parsed.message, 'critical');
      }
    } finally {
      this.triggering.set(false);
    }
  }

  async pollRunOnce(runId: string): Promise<void> {
    try {
      const [run, srcs] = await Promise.all([
        firstValueFrom(this.repo.getIntegrationRun(runId)),
        firstValueFrom(this.repo.getIntegrationRunSources(runId)).catch(
          () => [] as SourceResult[],
        ),
      ]);
      this.activeRun.set(run);
      if (srcs.length > 0) {
        this.sources.set(srcs);
      }
      if (run.status !== 'RUNNING') {
        this.stopPolling();
        const patientId = this.contextStore.patientId();
        if (patientId) {
          await this.load();
          await this.contextStore.load(patientId);
        }
        this.toast.show(
          run.status === 'COMPLETED'
            ? 'Fuentes FHIR actualizadas.'
            : 'La actualización finalizó con incidencias.',
          run.status === 'COMPLETED' ? 'success' : 'critical',
        );
      }
    } catch {
      this.stopPolling();
    }
  }

  private startPolling(runId: string): void {
    this.stopPolling();
    this.ngZone.runOutsideAngular(() => {
      this.pollHandle = window.setInterval(() => {
        this.ngZone.run(() => {
          void this.pollRunOnce(runId);
        });
      }, 2000);
    });
  }

  private stopPolling(): void {
    if (this.pollHandle !== null) {
      window.clearInterval(this.pollHandle);
      this.pollHandle = null;
    }
  }
}
