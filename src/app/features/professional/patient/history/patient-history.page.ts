import { CommonModule } from '@angular/common';
import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import {
  Establishment,
  InformationStatus,
} from '../../../../core/models/clinical.models';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
} from '../../../../shared/ui';
import {
  EncounterType,
  HistoryEntry,
} from '../data/clinical-consultation.models';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';

@Component({
  selector: 'app-patient-history-page',
  imports: [
    CommonModule,
    FormsModule,
    ScDateTimePipe,
    ScButtonComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-5">
      <section class="rounded-card border border-border bg-surface p-4 shadow-sm">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label for="hist-from" class="mb-1 block text-xs font-medium text-text-muted">
              Desde
            </label>
            <input
              id="hist-from"
              type="date"
              [(ngModel)]="fromDate"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="hist-to" class="mb-1 block text-xs font-medium text-text-muted">
              Hasta
            </label>
            <input
              id="hist-to"
              type="date"
              [(ngModel)]="toDate"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="hist-est" class="mb-1 block text-xs font-medium text-text-muted">
              Establecimiento
            </label>
            <select
              id="hist-est"
              [(ngModel)]="establishmentId"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Todos los establecimientos</option>
              @for (est of establishments(); track est.establishmentId) {
                <option [value]="est.establishmentId">
                  {{ est.name }}
                </option>
              }
            </select>
          </div>
          <div class="flex items-end gap-2">
            <sc-button variant="primary" icon="filter_list" (clicked)="applyFilters()">
              Filtrar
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
          title="Historial no incluido en la autorización"
          [message]="strings.common.categoryNotAuthorized"
        ></sc-empty-state>
      } @else if (items().length === 0) {
        <sc-empty-state
          icon="history"
          title="Sin atenciones disponibles"
          [message]="strings.common.categoryNotAvailable"
        ></sc-empty-state>
      } @else {
        @if (status() === 'PARTIAL') {
          <p class="rounded-control border border-warning bg-warning-bg px-3 py-2 text-xs text-warning">
            Algunas fuentes clínicas no respondieron al momento de consultar el historial.
          </p>
        }

        <ol class="relative space-y-4 border-l-2 border-border pl-6">
          @for (entry of items(); track entry.recordId) {
            <li class="relative rounded-card border border-border bg-surface p-4 shadow-sm">
              <span
                class="absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2 border-surface bg-primary"
                aria-hidden="true"
              ></span>

              <div class="flex flex-wrap items-start justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="rounded-chip bg-primary-light px-2.5 py-0.5 text-xs font-semibold text-primary">
                      {{ encounterLabel(entry.type) }}
                    </span>
                    <span class="text-xs font-medium text-text-muted">
                      {{ entry.date | scDateTime }}
                    </span>
                    @if (entry.provenance.validationStatus === 'NOT_VALIDATED') {
                      <sc-status-chip status="NOT_VALIDATED"></sc-status-chip>
                    }
                  </div>
                  <h3 class="text-base font-semibold text-ink">
                    {{ entry.reason || 'Atención registrada' }}
                  </h3>
                  <p class="text-sm text-text-muted">
                    {{ entry.establishment.name }}
                    @if (entry.practitioner) {
                      <span>· {{ entry.practitioner }}</span>
                    }
                  </p>
                </div>

                <sc-button
                  variant="tertiary"
                  icon="source"
                  (clicked)="contextStore.openProvenance(entry.recordId)"
                >
                  Ver procedencia
                </sc-button>
              </div>
            </li>
          }
        </ol>

        @if (total() > pageSize) {
          <div class="flex items-center justify-between border-t border-border pt-3 text-sm text-text-muted">
            <span>Mostrando página {{ page() }} · Total {{ total() }} registros</span>
            <div class="flex gap-2">
              <sc-button
                variant="secondary"
                [disabled]="page() <= 1"
                (clicked)="changePage(page() - 1)"
              >
                Anterior
              </sc-button>
              <sc-button
                variant="secondary"
                [disabled]="page() * pageSize >= total()"
                (clicked)="changePage(page() + 1)"
              >
                Siguiente
              </sc-button>
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class PatientHistoryPageComponent implements OnInit {
  private readonly repo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  readonly contextStore = inject(PatientContextStore);
  readonly strings = APP_STRINGS;

  readonly pageSize = 20;
  fromDate = '';
  toDate = '';
  establishmentId = '';

  readonly establishments = signal<Establishment[]>([]);
  readonly items = signal<HistoryEntry[]>([]);
  readonly status = signal<InformationStatus>('AVAILABLE');
  readonly page = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private loadedPatientId = '';

  constructor() {
    effect(() => {
      const id = this.contextStore.patientId();
      if (id && id !== this.loadedPatientId) {
        this.loadedPatientId = id;
        this.page.set(1);
        void this.load();
      }
    });
  }

  ngOnInit(): void {
    void this.loadEstablishments();
  }

  async loadEstablishments(): Promise<void> {
    try {
      const list = await firstValueFrom(this.repo.getEstablishments());
      this.establishments.set(list);
    } catch {
      this.establishments.set([]);
    }
  }

  async load(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.getHistory(patientId, {
          from: this.fromDate || undefined,
          to: this.toDate || undefined,
          establishmentId: this.establishmentId || undefined,
          page: this.page(),
          size: this.pageSize,
        }),
      );
      this.items.set(res.items);
      this.status.set(res.status);
      this.total.set(res.total);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  applyFilters(): void {
    this.page.set(1);
    void this.load();
  }

  clearFilters(): void {
    this.fromDate = '';
    this.toDate = '';
    this.establishmentId = '';
    this.page.set(1);
    void this.load();
  }

  changePage(nextPage: number): void {
    this.page.set(nextPage);
    void this.load();
  }

  encounterLabel(type: EncounterType): string {
    switch (type) {
      case 'OUTPATIENT':
        return 'Consulta externa';
      case 'EMERGENCY':
        return 'Emergencia';
      case 'INPATIENT':
        return 'Hospitalización';
      default:
        return 'Atención';
    }
  }
}
