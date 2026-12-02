import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { InformationStatus } from '../../../../core/models/clinical.models';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import { ScValueUnitPipe } from '../../../../shared/pipes/sc-value-unit.pipe';
import {
  ScButtonComponent,
  ScDataTableComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScTableColumn,
  ScTrendChartComponent,
  TrendChartPoint,
} from '../../../../shared/ui';
import {
  Observation,
  ObservationSeries,
} from '../data/clinical-consultation.models';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';

@Component({
  selector: 'app-patient-results-page',
  imports: [
    CommonModule,
    FormsModule,
    ScDateTimePipe,
    ScValueUnitPipe,
    ScButtonComponent,
    ScDataTableComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScTrendChartComponent,
  ],
  template: `
    <div class="space-y-5">
      <section class="rounded-card border border-border bg-surface p-4 shadow-sm">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label for="obs-code" class="mb-1 block text-xs font-medium text-text-muted">
              Código o examen
            </label>
            <input
              id="obs-code"
              type="text"
              [(ngModel)]="codeFilter"
              placeholder="Ej. 2345-7 o Glucosa"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="obs-from" class="mb-1 block text-xs font-medium text-text-muted">
              Desde
            </label>
            <input
              id="obs-from"
              type="date"
              [(ngModel)]="fromDate"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="obs-to" class="mb-1 block text-xs font-medium text-text-muted">
              Hasta
            </label>
            <input
              id="obs-to"
              type="date"
              [(ngModel)]="toDate"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div class="flex items-end gap-2">
            <sc-button variant="primary" icon="search" (clicked)="applyFilters()">
              Buscar
            </sc-button>
            <sc-button variant="tertiary" (clicked)="clearFilters()">
              Limpiar
            </sc-button>
          </div>
        </div>
      </section>

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="load()"></sc-error-state>
      } @else if (status() === 'NOT_AUTHORIZED') {
        <sc-empty-state
          icon="lock"
          title="Resultados no incluidos en la autorización"
          [message]="strings.common.categoryNotAuthorized"
        ></sc-empty-state>
      } @else if (items().length === 0) {
        <sc-empty-state
          icon="biotech"
          title="Sin resultados disponibles"
          [message]="strings.common.categoryNotAvailable"
        ></sc-empty-state>
      } @else {
        @if (status() === 'PARTIAL') {
          <p class="rounded-control border border-warning bg-warning-bg px-3 py-2 text-xs text-warning">
            Algunas fuentes clínicas no respondieron al momento de consultar los resultados.
          </p>
        }

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="xl:col-span-7">
            <sc-data-table
              [columns]="columns"
              [rows]="items()"
              [selectedRow]="selectedRow()"
            >
              <ng-template #scRow let-row>
                <td class="px-4 py-3">
                  <button
                    type="button"
                    (click)="selectObservation(row)"
                    class="text-left font-medium text-ink hover:text-primary hover:underline"
                  >
                    {{ row.display }}
                  </button>
                  <div class="font-mono text-xs text-text-muted">{{ row.code }}</div>
                </td>
                <td class="px-4 py-3 text-right font-mono text-sm font-semibold text-ink sc-tabular">
                  {{ (row.value ?? row.valueText) | scValueUnit: row.unit }}
                </td>
                <td class="px-4 py-3 text-xs text-text-muted">
                  @if (row.referenceLow !== null && row.referenceLow !== undefined && row.referenceHigh !== null && row.referenceHigh !== undefined) {
                    {{ row.referenceLow }} – {{ row.referenceHigh }} {{ row.unit }}
                  } @else {
                    —
                  }
                </td>
                <td class="px-4 py-3">
                  @if (row.interpretation) {
                    <span
                      class="inline-flex items-center gap-1 rounded-chip border px-2 py-0.5 text-xs font-medium"
                      [ngClass]="interpretationClass(row.interpretation)"
                    >
                      {{ interpretationLabel(row.interpretation) }}
                    </span>
                  } @else {
                    <span class="text-xs text-text-muted">—</span>
                  }
                </td>
                <td class="px-4 py-3 text-xs text-text-muted">
                  <div>{{ row.provenance.establishmentName }}</div>
                  <div>{{ row.effectiveAt | scDateTime }}</div>
                </td>
                <td class="px-4 py-3 text-right">
                  <div class="flex justify-end gap-1">
                    <sc-button
                      variant="tertiary"
                      icon="show_chart"
                      (clicked)="selectObservation(row)"
                    >
                      Tendencia
                    </sc-button>
                    <sc-button
                      variant="tertiary"
                      icon="source"
                      (clicked)="contextStore.openProvenance(row.recordId)"
                    >
                      Origen
                    </sc-button>
                  </div>
                </td>
              </ng-template>
            </sc-data-table>
          </div>

          <div class="xl:col-span-5">
            @if (seriesLoading()) {
              <sc-skeleton [rows]="3"></sc-skeleton>
            } @else if (seriesError()) {
              <sc-error-state
                [message]="seriesError()!"
                (retry)="reloadSeries()"
              ></sc-error-state>
            } @else {
              @if (series(); as currentSeries) {
                <sc-trend-chart
                  [title]="currentSeries.display"
                  [unit]="currentSeries.unit"
                  [referenceLow]="currentSeries.referenceLow ?? null"
                  [referenceHigh]="currentSeries.referenceHigh ?? null"
                  [points]="chartPoints()"
                ></sc-trend-chart>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class PatientResultsPageComponent {
  private readonly repo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  readonly contextStore = inject(PatientContextStore);
  readonly strings = APP_STRINGS;

  codeFilter = '';
  fromDate = '';
  toDate = '';

  readonly items = signal<Observation[]>([]);
  readonly status = signal<InformationStatus>('AVAILABLE');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly selectedRow = signal<Observation | null>(null);
  readonly series = signal<ObservationSeries | null>(null);
  readonly seriesLoading = signal(false);
  readonly seriesError = signal<string | null>(null);

  readonly chartPoints = computed<TrendChartPoint[]>(() =>
    (this.series()?.points ?? []).map((p) => ({
      value: p.value,
      effectiveAt: p.effectiveAt,
      establishmentName: p.provenance.establishmentName,
    })),
  );

  readonly columns: ScTableColumn<Observation>[] = [
    { key: 'display', header: 'Examen' },
    {
      key: 'value',
      header: 'Resultado',
      alignRight: true,
      numeric: true,
      sortable: true,
      sortValue: (r) => r.value ?? 0,
    },
    { key: 'reference', header: 'Referencia' },
    { key: 'interpretation', header: 'Interpretación' },
    {
      key: 'effectiveAt',
      header: 'Establecimiento y fecha',
      sortable: true,
      sortValue: (r) => r.effectiveAt,
    },
    { key: 'actions', header: 'Acciones', alignRight: true },
  ];

  private loadedPatientId = '';

  constructor() {
    effect(() => {
      const id = this.contextStore.patientId();
      if (id && id !== this.loadedPatientId) {
        this.loadedPatientId = id;
        void this.load();
      }
    });
  }

  async load(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.series.set(null);
    this.selectedRow.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.getObservations(patientId, {
          code: this.codeFilter.trim() || undefined,
          from: this.fromDate || undefined,
          to: this.toDate || undefined,
          page: 1,
          size: 20,
        }),
      );
      this.items.set(res.items);
      this.status.set(res.status);
      const firstNumeric = res.items.find(
        (o) => o.value !== null && o.value !== undefined,
      );
      if (firstNumeric) {
        await this.selectObservation(firstNumeric);
      }
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async selectObservation(obs: Observation): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.selectedRow.set(obs);
    this.seriesLoading.set(true);
    this.seriesError.set(null);
    try {
      const data = await firstValueFrom(
        this.repo.getObservationSeries(patientId, obs.code),
      );
      this.series.set(data);
    } catch (err) {
      this.seriesError.set(parseApiError(err).message);
    } finally {
      this.seriesLoading.set(false);
    }
  }

  reloadSeries(): void {
    const current = this.selectedRow();
    if (current) {
      void this.selectObservation(current);
    }
  }

  applyFilters(): void {
    void this.load();
  }

  clearFilters(): void {
    this.codeFilter = '';
    this.fromDate = '';
    this.toDate = '';
    void this.load();
  }

  interpretationLabel(interpretation: string): string {
    switch (interpretation) {
      case 'CRITICAL':
        return 'Crítico';
      case 'HIGH':
        return 'Alto';
      case 'LOW':
        return 'Bajo';
      default:
        return 'Normal';
    }
  }

  interpretationClass(interpretation: string): string {
    switch (interpretation) {
      case 'CRITICAL':
        return 'border-critical bg-critical-bg text-critical';
      case 'HIGH':
      case 'LOW':
        return 'border-warning bg-warning-bg text-warning';
      default:
        return 'border-success bg-success-bg text-success';
    }
  }
}
