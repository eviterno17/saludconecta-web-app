import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { Coverage, SourceCoverage } from '../../core/models/clinical.models';
import { formatScDateTime } from '../pipes/sc-date-time.pipe';

@Component({
  selector: 'sc-coverage-banner',
  imports: [CommonModule],
  template: `
    @if (showBanner) {
      <div
        role="status"
        aria-live="polite"
        class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-bg px-4 py-3 text-sm text-ink"
      >
        <div class="flex items-start gap-2.5">
          <span
            class="material-symbols-rounded mt-0.5 text-[20px] text-warning"
            aria-hidden="true"
            >sync_problem</span
          >
          <div class="flex flex-col gap-0.5">
            @for (line of messages; track line) {
              <span class="font-medium">{{ line }}</span>
            }
          </div>
        </div>
        <button
          type="button"
          (click)="viewSources.emit()"
          class="inline-flex min-h-[36px] items-center gap-1 rounded-control border border-warning/40 bg-surface px-3 py-1.5 text-xs font-semibold text-warning hover:bg-background"
        >
          <span>{{ strings.common.viewSources }}</span>
        </button>
      </div>
    }
  `,
})
export class ScCoverageBannerComponent {
  @Input() coverage: Coverage | null = null;
  @Output() viewSources = new EventEmitter<void>();

  readonly strings = APP_STRINGS;

  get failingSources(): SourceCoverage[] {
    if (!this.coverage) {
      return [];
    }
    return this.coverage.sources.filter((s) => s.status !== 'RESPONDED');
  }

  get showBanner(): boolean {
    if (!this.coverage) {
      return false;
    }
    return (
      this.coverage.status !== 'COMPLETE' || this.failingSources.length > 0
    );
  }

  get messages(): string[] {
    if (this.failingSources.length > 0) {
      return this.failingSources.map((src) =>
        this.strings.common.sourceNoResponse(
          src.name,
          formatScDateTime(src.lastUpdatedAt ?? this.coverage?.lastUpdatedAt),
        ),
      );
    }
    if (this.coverage?.status === 'NONE') {
      return [this.strings.common.categoryNotAvailable];
    }
    return [];
  }
}
