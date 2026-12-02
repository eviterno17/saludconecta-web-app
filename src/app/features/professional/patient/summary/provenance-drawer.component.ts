import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { ProvenanceDetail } from '../../../../core/models/clinical.models';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import {
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
} from '../../../../shared/ui';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';

@Component({
  selector: 'app-provenance-drawer',
  imports: [
    CommonModule,
    ScDateTimePipe,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    @if (recordId) {
      <div class="fixed inset-0 z-40 flex justify-end bg-ink/40">
        <div
          class="flex h-full w-full max-w-md flex-col border-l border-border bg-surface shadow-2xl"
          role="dialog"
          aria-modal="true"
          aria-label="Procedencia del registro clínico"
        >
          <header class="flex items-center justify-between border-b border-border px-5 py-4">
            <div class="flex items-center gap-2">
              <span class="material-symbols-rounded text-primary" aria-hidden="true"
                >source</span
              >
              <h2 class="text-base font-semibold text-ink">Procedencia del dato</h2>
            </div>
            <button
              type="button"
              aria-label="Cerrar panel de procedencia"
              (click)="close()"
              class="inline-flex h-9 w-9 items-center justify-center rounded-control text-text-muted hover:bg-background hover:text-ink"
            >
              <span class="material-symbols-rounded text-[20px]" aria-hidden="true"
                >close</span
              >
            </button>
          </header>

          <div class="flex-1 overflow-y-auto p-5">
            @if (loading()) {
              <sc-skeleton [rows]="2"></sc-skeleton>
            } @else if (error()) {
              <sc-error-state
                [message]="error()!"
                (retry)="loadDetail()"
              ></sc-error-state>
            } @else if (detail()) {
              <dl class="space-y-4 text-sm">
                <div>
                  <dt class="text-xs font-medium text-text-muted">Establecimiento origen</dt>
                  <dd class="mt-1 font-semibold text-ink">
                    {{ detail()!.provenance.establishmentName }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Fuente FHIR</dt>
                  <dd class="mt-1 font-mono text-xs text-ink">
                    {{ detail()!.provenance.sourceId }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Tipo de recurso</dt>
                  <dd class="mt-1 font-mono text-xs text-ink">
                    {{ detail()!.resourceType }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Autor</dt>
                  <dd class="mt-1 text-ink">
                    {{ detail()!.provenance.author || strings.common.unknownAuthor }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Validación</dt>
                  <dd class="mt-1">
                    <sc-status-chip
                      [status]="detail()!.provenance.validationStatus || 'UNKNOWN'"
                    ></sc-status-chip>
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Fecha de registro</dt>
                  <dd class="mt-1 text-ink">
                    {{ detail()!.provenance.recordedAt | scDateTime }}
                  </dd>
                </div>
                <div>
                  <dt class="text-xs font-medium text-text-muted">Integrado en SaludConecta</dt>
                  <dd class="mt-1 text-ink">
                    {{ detail()!.integratedAt | scDateTime }}
                  </dd>
                </div>
                <div class="grid grid-cols-2 gap-3 rounded-control bg-background p-3">
                  <div>
                    <dt class="text-[11px] font-medium text-text-muted">Versión origen</dt>
                    <dd class="mt-0.5 font-mono text-xs text-ink">
                      v{{ detail()!.sourceVersion }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-[11px] font-medium text-text-muted">Identificador</dt>
                    <dd class="mt-0.5 truncate font-mono text-xs text-ink">
                      {{ detail()!.recordId }}
                    </dd>
                  </div>
                </div>
              </dl>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class ProvenanceDrawerComponent implements OnInit, OnChanges, OnDestroy {
  private readonly repo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  readonly strings = APP_STRINGS;

  @Input() patientId = '';
  @Input() recordId: string | null = null;
  @Output() closed = new EventEmitter<void>();

  readonly detail = signal<ProvenanceDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    if (this.recordId && this.patientId && !this.detail() && !this.loading()) {
      void this.loadDetail();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['recordId'] || changes['patientId']) && this.recordId && this.patientId) {
      void this.loadDetail();
    }
  }

  ngOnDestroy(): void {
    this.detail.set(null);
  }

  async loadDetail(): Promise<void> {
    if (!this.recordId || !this.patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.getProvenance(this.patientId, this.recordId),
      );
      this.detail.set(res);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  close(): void {
    this.closed.emit();
  }
}
