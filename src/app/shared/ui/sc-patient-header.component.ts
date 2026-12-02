import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { PatientHeaderData } from '../../core/models/clinical.models';
import { ScDateTimePipe } from '../pipes/sc-date-time.pipe';
import { ScStatusChipComponent } from './sc-status-chip.component';

@Component({
  selector: 'sc-patient-header',
  imports: [CommonModule, ScDateTimePipe, ScStatusChipComponent],
  template: `
    <section
      class="rounded-card border p-4 shadow-sm"
      [ngClass]="
        header.authorization === 'EMERGENCY_ACTIVE'
          ? 'border-critical bg-critical-bg/50'
          : 'border-primary/25 bg-primary-light/60'
      "
    >
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2.5">
            <h1 class="text-xl font-semibold text-ink">{{ header.fullName }}</h1>
            <span class="font-mono text-xs text-text-muted">{{
              header.maskedDocument
            }}</span>
            @if (header.age !== null && header.age !== undefined) {
              <span class="text-sm text-text-muted">
                · {{ header.age }} {{ strings.common.yearsSuffix }}
              </span>
            }
          </div>

          <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span class="font-semibold text-text-muted">Alergias:</span>
            @if (header.allergiesStatus === 'NOT_AUTHORIZED') {
              <sc-status-chip status="NOT_AUTHORIZED"></sc-status-chip>
            } @else if (header.allergiesStatus === 'NOT_AVAILABLE') {
              <sc-status-chip status="NOT_AVAILABLE"></sc-status-chip>
            } @else if (header.allergiesSummary && header.allergiesSummary.length > 0) {
              @for (allergy of header.allergiesSummary; track allergy) {
                <span
                  class="rounded-full bg-critical-bg px-2.5 py-0.5 font-semibold text-critical"
                >
                  {{ allergy }}
                </span>
              }
            } @else {
              <span class="text-text-muted">{{ strings.common.notAvailable }}</span>
            }
          </div>
        </div>

        <div class="flex flex-col items-end gap-1">
          <sc-status-chip [status]="header.authorization"></sc-status-chip>
          @if (header.authorizationValidUntil) {
            <span
              class="text-xs font-medium"
              [ngClass]="
                header.authorization === 'EMERGENCY_ACTIVE'
                  ? 'text-critical'
                  : 'text-text-muted'
              "
            >
              {{ validityPrefix }} {{ header.authorizationValidUntil | scDateTime }}
            </span>
          }
        </div>
      </div>
    </section>
  `,
})
export class ScPatientHeaderComponent {
  @Input({ required: true }) header!: PatientHeaderData;

  readonly strings = APP_STRINGS;

  get validityPrefix(): string {
    return this.header.authorization === 'EMERGENCY_ACTIVE'
      ? 'Acceso de emergencia hasta'
      : 'Vigente hasta';
  }
}
