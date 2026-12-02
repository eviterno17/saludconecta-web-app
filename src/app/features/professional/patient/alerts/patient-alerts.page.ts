import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScClinicalItemComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScToastService,
} from '../../../../shared/ui';
import { PatientContextStore } from '../shell/patient-context.store';
import {
  ALERTS_REPOSITORY,
  AlertEvidenceItem,
  AlertPriority,
  AlertReview,
  AlertReviewDecision,
  AlertStatus,
  ClinicalAlert,
} from './data/alerts.repository';

@Component({
  selector: 'app-patient-alerts-page',
  imports: [
    CommonModule,
    FormsModule,
    ScDateTimePipe,
    ScButtonComponent,
    ScClinicalItemComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-5">
      <section class="rounded-card border border-border bg-surface p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-ink">
              Alertas e inconsistencias clínicas
            </h2>
            <p class="text-xs text-text-muted">
              Revise la evidencia de origen y registre la decisión clínica correspondiente.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <div class="flex items-center gap-2">
              <label for="alert-priority" class="text-xs font-medium text-text-muted">
                Prioridad:
              </label>
              <select
                id="alert-priority"
                [(ngModel)]="priorityFilter"
                (ngModelChange)="loadAlerts()"
                class="h-[40px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Todas</option>
                <option value="HIGH">Alta</option>
                <option value="MEDIUM">Media</option>
                <option value="LOW">Baja</option>
              </select>
            </div>
            <div class="flex items-center gap-2">
              <label for="alert-status" class="text-xs font-medium text-text-muted">
                Estado:
              </label>
              <select
                id="alert-status"
                [(ngModel)]="statusFilter"
                (ngModelChange)="loadAlerts()"
                class="h-[40px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Todas</option>
                <option value="NEW">Nuevas</option>
                <option value="REVIEWED">Revisadas</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="loadAlerts()"></sc-error-state>
      } @else if (alerts().length === 0) {
        <sc-empty-state
          icon="verified"
          title="Sin alertas para mostrar"
          [message]="emptyMessage() || strings.common.emptyAlerts"
        ></sc-empty-state>
      } @else {
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="space-y-3 xl:col-span-5">
            @for (alert of alerts(); track alert.alertId) {
              <button
                type="button"
                (click)="selectAlert(alert)"
                class="w-full rounded-card border bg-surface p-4 text-left shadow-sm transition-colors hover:border-primary"
                [ngClass]="selectedAlert()?.alertId === alert.alertId ? 'border-primary bg-primary-light' : 'border-border'"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <sc-status-chip [status]="alert.priority"></sc-status-chip>
                    <sc-status-chip [status]="alert.status"></sc-status-chip>
                  </div>
                  <span class="text-xs text-text-muted">
                    {{ alert.createdAt | scDateTime }}
                  </span>
                </div>
                <h3 class="mt-2 text-sm font-semibold text-ink">
                  {{ alert.title }}
                </h3>
                <p class="mt-1 text-xs text-text-muted">
                  Regla {{ alert.rule.ruleId }} v{{ alert.rule.version }} · {{ alert.rule.description }}
                </p>
              </button>
            }
          </div>

          <div class="xl:col-span-7">
            @if (selectedAlert(); as alert) {
              <div class="space-y-5 rounded-card border border-border bg-surface p-5 shadow-sm">
                <header class="border-b border-border/60 pb-4">
                  <div class="flex flex-wrap items-center gap-2">
                    <sc-status-chip [status]="alert.priority"></sc-status-chip>
                    <sc-status-chip [status]="alert.status"></sc-status-chip>
                    <span class="text-xs text-text-muted">
                      {{ alert.createdAt | scDateTime }}
                    </span>
                  </div>
                  <h3 class="mt-2 text-lg font-semibold text-ink">
                    {{ alert.title }}
                  </h3>
                  <p class="mt-1 text-sm text-text-muted">
                    Regla {{ alert.rule.ruleId }} (v{{ alert.rule.version }}): {{ alert.rule.description }}
                  </p>
                </header>

                <section class="space-y-2">
                  <h4 class="text-sm font-semibold text-ink">
                    Evidencia clínica vinculada
                  </h4>
                  @if (detailLoading()) {
                    <sc-skeleton [rows]="2"></sc-skeleton>
                  } @else if (evidence().length === 0) {
                    <p class="rounded-control bg-background p-3 text-xs text-text-muted">
                      No hay registros de evidencia asociados directamente.
                    </p>
                  } @else {
                    <div class="space-y-2">
                      @for (ev of evidence(); track ev.resourceId) {
                        <sc-clinical-item
                          [title]="ev.display"
                          [subtitle]="ev.resourceType"
                          [valueLabel]="ev.value || ''"
                          [provenance]="ev.provenance"
                          (viewProvenance)="contextStore.openProvenance(ev.resourceId)"
                        ></sc-clinical-item>
                      }
                    </div>
                  }
                </section>

                <section class="space-y-2 border-t border-border/60 pt-4">
                  <h4 class="text-sm font-semibold text-ink">
                    Historial de revisiones
                  </h4>
                  @if (reviews().length === 0) {
                    <p class="text-xs text-text-muted">
                      Esta alerta aún no registra revisiones.
                    </p>
                  } @else {
                    <ul class="space-y-2">
                      @for (rev of reviews(); track rev.reviewId) {
                        <li class="rounded-control border border-border bg-background p-3 text-xs">
                          <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="font-semibold text-ink">
                              {{ decisionLabel(rev.decision) }}
                            </span>
                            <span class="text-text-muted">
                              {{ rev.reviewer.fullName }} · {{ rev.reviewedAt | scDateTime }}
                            </span>
                          </div>
                          <p class="mt-1 text-ink">{{ rev.observation }}</p>
                        </li>
                      }
                    </ul>
                  }
                </section>

                <form
                  (ngSubmit)="submitReview()"
                  class="space-y-3 border-t border-border/60 pt-4"
                >
                  <h4 class="text-sm font-semibold text-ink">
                    Marcar como revisada
                  </h4>

                  <div>
                    <label for="rev-decision" class="mb-1 block text-xs font-medium text-text-muted">
                      Decisión clínica
                    </label>
                    <select
                      id="rev-decision"
                      name="decision"
                      [(ngModel)]="reviewDecision"
                      class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                    >
                      <option value="CONFIRMED">Confirmada</option>
                      <option value="NEEDS_FOLLOW_UP">Requiere seguimiento</option>
                      <option value="DISMISSED">Descartada</option>
                    </select>
                  </div>

                  <div>
                    <div class="mb-1 flex items-center justify-between">
                      <label for="rev-obs" class="text-xs font-medium text-text-muted">
                        Observación clínica (mínimo 5 caracteres)
                      </label>
                      <span class="font-mono text-xs text-text-muted">
                        {{ reviewObservation.trim().length }}/500
                      </span>
                    </div>
                    <textarea
                      id="rev-obs"
                      name="observation"
                      rows="3"
                      maxlength="500"
                      [(ngModel)]="reviewObservation"
                      placeholder="Ej. Se verifica resultado con paciente y se ajusta pauta."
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
                      variant="primary"
                      icon="task_alt"
                      [loading]="submittingReview()"
                      [disabled]="reviewObservation.trim().length < 5"
                      disabledReason="Ingrese una observación de al menos 5 caracteres"
                    >
                      Registrar revisión
                    </sc-button>
                  </div>
                </form>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class PatientAlertsPageComponent {
  private readonly repo = inject(ALERTS_REPOSITORY);
  private readonly toast = inject(ScToastService);
  readonly contextStore = inject(PatientContextStore);
  readonly strings = APP_STRINGS;

  priorityFilter: AlertPriority | '' = '';
  statusFilter: AlertStatus | '' = '';

  readonly alerts = signal<ClinicalAlert[]>([]);
  readonly emptyMessage = signal<string | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly selectedAlert = signal<ClinicalAlert | null>(null);
  readonly evidence = signal<AlertEvidenceItem[]>([]);
  readonly reviews = signal<AlertReview[]>([]);
  readonly detailLoading = signal(false);

  reviewDecision: AlertReviewDecision = 'CONFIRMED';
  reviewObservation = '';
  readonly submittingReview = signal(false);
  readonly reviewError = signal<string | null>(null);

  private loadedPatientId = '';

  constructor() {
    effect(() => {
      const id = this.contextStore.patientId();
      if (id && id !== this.loadedPatientId) {
        this.loadedPatientId = id;
        void this.loadAlerts();
      }
    });
  }

  async loadAlerts(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.selectedAlert.set(null);
    this.evidence.set([]);
    this.reviews.set([]);
    try {
      const res = await firstValueFrom(
        this.repo.getPatientAlerts(patientId, {
          priority: this.priorityFilter || undefined,
          status: this.statusFilter || undefined,
        }),
      );
      const sorted = this.sortAlerts(res.items);
      this.alerts.set(sorted);
      this.emptyMessage.set(res.message ?? null);

      const currentId = this.selectedAlert()?.alertId;
      const toSelect =
        sorted.find((a) => a.alertId === currentId) ?? sorted[0] ?? null;
      if (toSelect) {
        await this.selectAlert(toSelect);
      }
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async selectAlert(alert: ClinicalAlert): Promise<void> {
    this.selectedAlert.set(alert);
    this.detailLoading.set(true);
    this.reviewError.set(null);
    try {
      const [ev, rev] = await Promise.all([
        firstValueFrom(this.repo.getAlertEvidence(alert.alertId)).catch(
          () => [] as AlertEvidenceItem[],
        ),
        firstValueFrom(this.repo.getAlertReviews(alert.alertId)).catch(
          () => [] as AlertReview[],
        ),
      ]);
      this.evidence.set(ev);
      this.reviews.set(rev);
    } finally {
      this.detailLoading.set(false);
    }
  }

  async submitReview(): Promise<void> {
    const alert = this.selectedAlert();
    const trimmed = this.reviewObservation.trim();
    if (!alert || trimmed.length < 5) {
      this.reviewError.set(
        'La observación clínica debe tener al menos 5 caracteres.',
      );
      return;
    }

    this.submittingReview.set(true);
    this.reviewError.set(null);
    try {
      await firstValueFrom(
        this.repo.createAlertReview(alert.alertId, {
          decision: this.reviewDecision,
          observation: trimmed,
        }),
      );
      this.reviewObservation = '';
      this.toast.show('Revisión registrada correctamente.', 'success');

      const patientId = this.contextStore.patientId();
      const [allRes] = await Promise.all([
        firstValueFrom(this.repo.getPatientAlerts(patientId)),
        this.loadAlerts(),
      ]);
      this.contextStore.updateNewAlertsFromList(allRes.items);
    } catch (err) {
      this.reviewError.set(parseApiError(err).message);
    } finally {
      this.submittingReview.set(false);
    }
  }

  decisionLabel(decision: AlertReviewDecision): string {
    switch (decision) {
      case 'CONFIRMED':
        return 'Confirmada';
      case 'NEEDS_FOLLOW_UP':
        return 'Requiere seguimiento';
      case 'DISMISSED':
        return 'Descartada';
    }
  }

  private sortAlerts(list: ClinicalAlert[]): ClinicalAlert[] {
    const rank: Record<AlertPriority, number> = {
      HIGH: 0,
      MEDIUM: 1,
      LOW: 2,
    };
    return [...list].sort((a, b) => {
      const diff = rank[a.priority] - rank[b.priority];
      if (diff !== 0) {
        return diff;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }
}
