import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { formatScValueUnit } from '../../../../shared/pipes/sc-value-unit.pipe';
import {
  ScCategoryCardComponent,
  ScClinicalItemComponent,
  ScCoverageBannerComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
} from '../../../../shared/ui';
import { PatientContextStore } from '../shell/patient-context.store';

@Component({
  selector: 'app-patient-summary-page',
  imports: [
    CommonModule,
    RouterLink,
    ScCategoryCardComponent,
    ScClinicalItemComponent,
    ScCoverageBannerComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
  ],
  template: `
    @if (store.loading()) {
      <sc-skeleton [rows]="4"></sc-skeleton>
    } @else if (store.errorStatus() === 403) {
      <sc-empty-state
        icon="lock"
        title="Sin consentimiento ni acceso de emergencia vigente"
        [message]="store.error() || 'Debe solicitar acceso al paciente o activar acceso de emergencia en situaciones críticas.'"
        actionLabel="Volver al buscador"
        (action)="goHome()"
      ></sc-empty-state>
    } @else if (store.error()) {
      <sc-error-state
        [message]="store.error()!"
        (retry)="reload()"
      ></sc-error-state>
    } @else {
      @if (store.summary(); as summary) {
      <div class="space-y-4">
        <sc-coverage-banner
          [coverage]="summary.coverage"
          (viewSources)="openSourcesTab()"
        ></sc-coverage-banner>

        @if (store.highNewAlerts().length > 0) {
          <div
            role="alert"
            class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-critical/40 bg-critical-bg px-4 py-3 text-sm"
          >
            <div class="flex items-center gap-2.5 text-critical">
              <span class="material-symbols-rounded text-[22px]" aria-hidden="true"
                >warning</span
              >
              <div>
                <p class="font-semibold">
                  {{ store.highNewAlerts().length }} alerta(s) de prioridad alta sin revisar
                </p>
                <p class="text-xs text-ink/80">
                  {{ store.highNewAlerts()[0].title }}
                </p>
              </div>
            </div>
            <a
              routerLink="../alerts"
              class="inline-flex min-h-[36px] items-center rounded-control bg-critical px-3 py-1.5 text-xs font-semibold text-white hover:bg-critical/90"
            >
              Revisar alertas
            </a>
          </div>
        }

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <sc-category-card
            [title]="strings.categories.ALLERGIES"
            icon="medication_liquid"
            [critical]="true"
            [count]="summary.allergies.items.length"
            [status]="summary.allergies.status"
            [updatedAt]="summary.coverage.lastUpdatedAt"
          >
            @for (item of summary.allergies.items; track item.recordId) {
              <sc-clinical-item
                [title]="item.substance"
                [subtitle]="item.reaction || ''"
                [status]="item.criticality || ''"
                [highlightCritical]="item.criticality === 'HIGH'"
                [provenance]="item.provenance"
                (viewProvenance)="store.openProvenance(item.recordId)"
              ></sc-clinical-item>
            }
          </sc-category-card>

          <sc-category-card
            [title]="strings.categories.CONDITIONS"
            icon="medical_information"
            [count]="summary.conditions.items.length"
            [status]="summary.conditions.status"
            [updatedAt]="summary.coverage.lastUpdatedAt"
          >
            @for (item of summary.conditions.items; track item.recordId) {
              <sc-clinical-item
                [title]="item.description"
                [subtitle]="item.onsetDate ? 'Inicio: ' + item.onsetDate : ''"
                [status]="item.clinicalStatus || ''"
                [provenance]="item.provenance"
                (viewProvenance)="store.openProvenance(item.recordId)"
              ></sc-clinical-item>
            }
          </sc-category-card>

          <sc-category-card
            [title]="strings.categories.MEDICATIONS"
            icon="prescriptions"
            [count]="summary.medications.items.length"
            [status]="summary.medications.status"
            [updatedAt]="summary.coverage.lastUpdatedAt"
          >
            @for (item of summary.medications.items; track item.recordId) {
              <sc-clinical-item
                [title]="item.name"
                [subtitle]="item.dosage || ''"
                [status]="item.status || ''"
                [provenance]="item.provenance"
                (viewProvenance)="store.openProvenance(item.recordId)"
              ></sc-clinical-item>
            }
          </sc-category-card>

          <sc-category-card
            title="Últimos resultados"
            icon="biotech"
            [count]="summary.latestObservations.items.length"
            [status]="summary.latestObservations.status"
            [updatedAt]="summary.coverage.lastUpdatedAt"
          >
            @for (item of summary.latestObservations.items; track item.recordId) {
              <sc-clinical-item
                [title]="item.display"
                [valueLabel]="formatValue(item.value ?? item.valueText, item.unit)"
                [subtitle]="rangeText(item.referenceLow, item.referenceHigh, item.unit)"
                [highlightCritical]="item.interpretation === 'CRITICAL'"
                [provenance]="item.provenance"
                (viewProvenance)="store.openProvenance(item.recordId)"
              ></sc-clinical-item>
            }
          </sc-category-card>
        </div>
      </div>
      }
    }
  `,
})
export class PatientSummaryPageComponent {
  readonly store = inject(PatientContextStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly strings = APP_STRINGS;

  formatValue(val: number | string | null | undefined, unit?: string | null): string {
    return formatScValueUnit(val, unit);
  }

  rangeText(
    low?: number | null,
    high?: number | null,
    unit?: string | null,
  ): string {
    if (low === null || low === undefined || high === null || high === undefined) {
      return '';
    }
    return `Rango: ${low} – ${high}${unit ? ' ' + unit : ''}`;
  }

  async openSourcesTab(): Promise<void> {
    await this.router.navigate(['../sources'], { relativeTo: this.route });
  }

  async goHome(): Promise<void> {
    await this.router.navigateByUrl('/professional/home');
  }

  async reload(): Promise<void> {
    const id = this.store.patientId();
    if (id) {
      await this.store.load(id);
    }
  }
}
