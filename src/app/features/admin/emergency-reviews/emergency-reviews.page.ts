import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { APP_STRINGS } from '../../../core/l10n/app-strings';
import { ScDateTimePipe } from '../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScToastService,
} from '../../../shared/ui';
import {
  EmergencyAccessRecord,
  EmergencyReviewDecision,
  EmergencyReviewStatus,
} from '../data/admin.models';
import { ADMIN_REPOSITORY } from '../data/admin.repository';

@Component({
  selector: 'app-emergency-reviews-page',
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
    <div class="space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-ink">
            Revisión de accesos de emergencia
          </h1>
          <p class="mt-1 text-sm text-text-muted">
            Audite los accesos sin consentimiento previo y califique su justificación clínica.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <label for="ea-status-filter" class="text-xs font-medium text-text-muted">
            Estado:
          </label>
          <select
            id="ea-status-filter"
            [(ngModel)]="statusFilter"
            (ngModelChange)="load()"
            class="h-[40px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          >
            <option value="">Todos</option>
            <option value="PENDING">Pendientes</option>
            <option value="JUSTIFIED">Justificados</option>
            <option value="NOT_JUSTIFIED">No justificados</option>
          </select>
        </div>
      </header>

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="load()"></sc-error-state>
      } @else if (items().length === 0) {
        <sc-empty-state
          icon="emergency"
          title="Sin accesos de emergencia"
          message="No hay registros de acceso de emergencia para el filtro seleccionado."
        ></sc-empty-state>
      } @else {
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="space-y-3 xl:col-span-5">
            @for (item of items(); track item.emergencyAccessId) {
              <button
                type="button"
                (click)="selectItem(item)"
                class="w-full rounded-card border bg-surface p-4 text-left shadow-sm transition-colors hover:border-primary"
                [ngClass]="selected()?.emergencyAccessId === item.emergencyAccessId ? 'border-primary bg-primary-light' : 'border-border'"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <sc-status-chip [status]="item.reviewStatus"></sc-status-chip>
                  <span class="text-xs text-text-muted">
                    {{ item.startsAt | scDateTime }}
                  </span>
                </div>
                <h2 class="mt-2 text-sm font-semibold text-ink">
                  Paciente: {{ item.patient.fullName }}
                </h2>
                <p class="mt-0.5 text-xs text-text-muted">
                  Profesional: {{ item.professional.fullName }}
                  @if (item.professional.establishment) {
                    <span> · {{ item.professional.establishment.name }}</span>
                  }
                </p>
                <p class="mt-1.5 text-xs text-ink">{{ item.reason }}</p>
              </button>
            }
          </div>

          <div class="xl:col-span-7">
            @if (selected(); as active) {
              <section class="space-y-4 rounded-card border border-border bg-surface p-5 shadow-sm">
                <div class="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
                  <div>
                    <sc-status-chip [status]="active.reviewStatus"></sc-status-chip>
                    <h2 class="mt-2 text-lg font-semibold text-ink">
                      {{ active.reason }}
                    </h2>
                    <p class="text-xs text-text-muted">
                      Vigencia: {{ active.startsAt | scDateTime }} – {{ active.endsAt | scDateTime }}
                    </p>
                  </div>
                </div>

                <dl class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt class="text-xs font-medium text-text-muted">Paciente</dt>
                    <dd class="mt-0.5 font-medium text-ink">{{ active.patient.fullName }}</dd>
                  </div>
                  <div>
                    <dt class="text-xs font-medium text-text-muted">Profesional solicitante</dt>
                    <dd class="mt-0.5 font-medium text-ink">
                      {{ active.professional.fullName }}
                      @if (active.professional.establishment) {
                        <span class="text-xs text-text-muted">
                          ({{ active.professional.establishment.name }})
                        </span>
                      }
                    </dd>
                  </div>
                  <div class="sm:col-span-2">
                    <dt class="text-xs font-medium text-text-muted">Justificación registrada</dt>
                    <dd class="mt-1 rounded-control bg-background p-3 text-sm text-ink">
                      {{ active.justification }}
                    </dd>
                  </div>
                  <div class="sm:col-span-2">
                    <dt class="text-xs font-medium text-text-muted">Categorías habilitadas</dt>
                    <dd class="mt-1 flex flex-wrap gap-1.5">
                      @for (cat of active.scope; track cat) {
                        <span class="rounded-chip bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary">
                          {{ strings.categories[cat] }}
                        </span>
                      }
                    </dd>
                  </div>
                </dl>

                @if (active.reviewStatus === 'PENDING') {
                  <form
                    (ngSubmit)="submitReview()"
                    class="space-y-3 border-t border-border/60 pt-4"
                  >
                    <h3 class="text-sm font-semibold text-ink">
                      Dictamen administrativo
                    </h3>

                    <div class="flex flex-wrap gap-2">
                      <button
                        type="button"
                        (click)="decision = 'JUSTIFIED'"
                        class="rounded-control border px-3 py-2 text-xs font-semibold"
                        [ngClass]="decision === 'JUSTIFIED' ? 'border-success bg-success-bg text-success' : 'border-border bg-surface text-ink'"
                      >
                        Marcar como justificado
                      </button>
                      <button
                        type="button"
                        (click)="decision = 'NOT_JUSTIFIED'"
                        class="rounded-control border px-3 py-2 text-xs font-semibold"
                        [ngClass]="decision === 'NOT_JUSTIFIED' ? 'border-critical bg-critical-bg text-critical' : 'border-border bg-surface text-ink'"
                      >
                        Marcar como no justificado
                      </button>
                    </div>

                    <div>
                      <label for="ea-obs" class="mb-1 block text-xs font-medium text-text-muted">
                        Observación de auditoría (mínimo 5 caracteres)
                      </label>
                      <textarea
                        id="ea-obs"
                        name="observation"
                        rows="3"
                        [(ngModel)]="observation"
                        placeholder="Ej. Contraste con nota de ingreso de emergencia verificado."
                        class="w-full rounded-control border border-border bg-surface p-3 text-sm text-ink focus:border-primary focus:outline-none"
                      ></textarea>
                    </div>

                    @if (reviewError()) {
                      <p class="rounded-control border border-critical bg-critical-bg px-3 py-2 text-xs text-critical">
                        {{ reviewError() }}
                      </p>
                    }

                    <div class="flex justify-end">
                      <sc-button
                        type="submit"
                        [variant]="decision === 'NOT_JUSTIFIED' ? 'destructive' : 'primary'"
                        icon="fact_check"
                        [loading]="submitting()"
                        [disabled]="observation.trim().length < 5"
                        disabledReason="Ingrese una observación de al menos 5 caracteres"
                      >
                        Registrar dictamen
                      </sc-button>
                    </div>
                  </form>
                } @else {
                  <div class="rounded-control border border-border bg-background p-4 text-xs">
                    <p class="font-semibold text-ink">
                      Revisado por: {{ active.reviewedBy?.fullName || 'Administrador' }}
                    </p>
                    @if (active.reviewObservation) {
                      <p class="mt-1 text-ink">{{ active.reviewObservation }}</p>
                    }
                  </div>
                }
              </section>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class EmergencyReviewsPageComponent implements OnInit {
  private readonly repo = inject(ADMIN_REPOSITORY);
  private readonly toast = inject(ScToastService);
  readonly strings = APP_STRINGS;

  statusFilter: EmergencyReviewStatus | '' = '';
  readonly items = signal<EmergencyAccessRecord[]>([]);
  readonly selected = signal<EmergencyAccessRecord | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  decision: EmergencyReviewDecision = 'JUSTIFIED';
  observation = '';
  readonly submitting = signal(false);
  readonly reviewError = signal<string | null>(null);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.getEmergencyAccesses(this.statusFilter || undefined, 1, 30),
      );
      this.items.set(res.items);
      const currentId = this.selected()?.emergencyAccessId;
      const match =
        res.items.find((i) => i.emergencyAccessId === currentId) ??
        res.items[0] ??
        null;
      this.selected.set(match);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  selectItem(item: EmergencyAccessRecord): void {
    this.selected.set(item);
    this.reviewError.set(null);
    this.observation = '';
  }

  async submitReview(): Promise<void> {
    const active = this.selected();
    const obs = this.observation.trim();
    if (!active || obs.length < 5) {
      this.reviewError.set(
        'La observación de auditoría debe tener al menos 5 caracteres.',
      );
      return;
    }

    this.submitting.set(true);
    this.reviewError.set(null);
    try {
      const updated = await firstValueFrom(
        this.repo.reviewEmergencyAccess(active.emergencyAccessId, {
          decision: this.decision,
          observation: obs,
        }),
      );
      this.selected.set(updated);
      this.observation = '';
      this.toast.show('Revisión de emergencia registrada.', 'success');
      await this.load();
    } catch (err) {
      this.reviewError.set(parseApiError(err).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
