import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { InformationStatus } from '../../core/models/clinical.models';
import { ScDateTimePipe } from '../pipes/sc-date-time.pipe';
import { ScStatusChipComponent } from './sc-status-chip.component';

@Component({
  selector: 'sc-category-card',
  imports: [CommonModule, ScDateTimePipe, ScStatusChipComponent],
  template: `
    <section
      class="flex flex-col rounded-card border border-border bg-surface p-4 shadow-sm"
    >
      <header class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div class="flex items-center gap-2">
          @if (icon) {
            <span
              class="material-symbols-rounded text-[20px]"
              [ngClass]="critical ? 'text-critical' : 'text-primary'"
              aria-hidden="true"
              >{{ icon }}</span
            >
          }
          <h3 class="text-base font-semibold text-ink">{{ title }}</h3>
          <span
            class="sc-tabular rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-text-muted"
          >
            {{ count }}
          </span>
        </div>
        <div class="flex items-center gap-2 text-xs text-text-muted">
          @if (status === 'NOT_AVAILABLE' || status === 'NOT_AUTHORIZED') {
            <sc-status-chip [status]="status"></sc-status-chip>
          } @else if (updatedAt) {
            <span>{{ strings.common.updatedOn }} {{ updatedAt | scDateTime }}</span>
          }
        </div>
      </header>

      @if (status === 'NOT_AUTHORIZED') {
        <div
          class="flex items-center gap-2 rounded-control bg-inactive-bg p-3 text-sm text-text-muted"
        >
          <span class="material-symbols-rounded text-[18px]" aria-hidden="true"
            >lock</span
          >
          <span>{{ strings.common.categoryNotAuthorized }}</span>
        </div>
      } @else if (status === 'NOT_AVAILABLE') {
        <div
          class="flex items-center gap-2 rounded-control bg-warning-bg p-3 text-sm text-warning"
        >
          <span class="material-symbols-rounded text-[18px]" aria-hidden="true"
            >cloud_off</span
          >
          <span>{{ strings.common.categoryNotAvailable }}</span>
        </div>
      } @else if (count === 0) {
        <p class="rounded-control bg-background p-3 text-sm text-text-muted">
          {{ emptyMessage || strings.common.categoryNotAvailable }}
        </p>
      } @else {
        <div class="flex flex-col gap-2.5">
          <ng-content />
        </div>
      }
    </section>
  `,
})
export class ScCategoryCardComponent {
  @Input({ required: true }) title!: string;
  @Input() icon = '';
  @Input() count = 0;
  @Input() status: InformationStatus = 'AVAILABLE';
  @Input() updatedAt?: string | null;
  @Input() emptyMessage = '';
  @Input() critical = false;

  readonly strings = APP_STRINGS;
}
