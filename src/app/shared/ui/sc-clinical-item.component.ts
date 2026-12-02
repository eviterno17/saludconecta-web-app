import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { Provenance } from '../../core/models/clinical.models';
import { formatScDateTime } from '../pipes/sc-date-time.pipe';
import { ScStatusChipComponent } from './sc-status-chip.component';

@Component({
  selector: 'sc-clinical-item',
  imports: [CommonModule, ScStatusChipComponent],
  template: `
    <div
      class="flex flex-col gap-1.5 rounded-control border p-3"
      [ngClass]="
        highlightCritical
          ? 'border-critical/40 bg-critical-bg/40'
          : 'border-border/70 bg-surface'
      "
    >
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-ink">{{ title }}</span>
            @if (valueLabel) {
              <span
                class="sc-tabular rounded bg-primary-light px-2 py-0.5 text-xs font-semibold text-primary"
              >
                {{ valueLabel }}
              </span>
            }
            @if (status) {
              <sc-status-chip [status]="status"></sc-status-chip>
            }
          </div>
          @if (subtitle) {
            <p class="mt-0.5 text-[13px] text-ink/90">{{ subtitle }}</p>
          }
        </div>
        @if (showProvenanceAction) {
          <button
            type="button"
            (click)="viewProvenance.emit()"
            class="inline-flex min-h-[32px] items-center gap-1 rounded-control px-2 py-1 text-xs font-medium text-primary hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <span class="material-symbols-rounded text-[15px]" aria-hidden="true"
              >info</span
            >
            <span>{{ strings.common.viewProvenance }}</span>
          </button>
        }
      </div>
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
        <span>{{ provenanceLine }}</span>
        @if (provenance.validationStatus) {
          <span>·</span>
          <sc-status-chip [status]="provenance.validationStatus"></sc-status-chip>
        }
      </div>
    </div>
  `,
})
export class ScClinicalItemComponent {
  @Input({ required: true }) title!: string;
  @Input() subtitle = '';
  @Input() valueLabel = '';
  @Input() status = '';
  @Input() highlightCritical = false;
  @Input() showProvenanceAction = true;
  @Input({ required: true }) provenance!: Provenance;
  @Output() viewProvenance = new EventEmitter<void>();

  readonly strings = APP_STRINGS;

  get provenanceLine(): string {
    const parts = [this.provenance.establishmentName];
    if (this.provenance.recordedAt) {
      parts.push(formatScDateTime(this.provenance.recordedAt));
    }
    parts.push(this.provenance.author || this.strings.common.unknownAuthor);
    return parts.join(' · ');
  }
}
