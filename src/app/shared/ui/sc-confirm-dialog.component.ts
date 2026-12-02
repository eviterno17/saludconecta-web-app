import { Component, EventEmitter, Input, Output } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { ScButtonComponent } from './sc-button.component';

@Component({
  selector: 'sc-confirm-dialog',
  imports: [ScButtonComponent],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'confirm-dialog-title'"
      >
        <div
          class="w-full max-w-lg rounded-modal border border-border bg-surface p-6 shadow-xl"
        >
          <div class="flex items-start gap-3">
            @if (destructive) {
              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-critical-bg text-critical"
              >
                <span class="material-symbols-rounded text-[22px]" aria-hidden="true"
                  >warning</span
                >
              </div>
            }
            <div class="flex-1">
              <h2 id="confirm-dialog-title" class="text-lg font-semibold text-ink">
                {{ title }}
              </h2>
              <p class="mt-1 text-sm text-text-muted">{{ description }}</p>
            </div>
          </div>

          <div class="mt-4">
            <ng-content />
          </div>

          <div class="mt-6 flex flex-wrap justify-end gap-3">
            <sc-button
              variant="secondary"
              [disabled]="loading"
              (clicked)="cancelled.emit()"
            >
              {{ cancelLabel }}
            </sc-button>
            <sc-button
              [variant]="destructive ? 'destructive' : 'primary'"
              [loading]="loading"
              [disabled]="confirmDisabled"
              (clicked)="confirmed.emit()"
            >
              {{ confirmLabel }}
            </sc-button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ScConfirmDialogComponent {
  @Input() open = false;
  @Input({ required: true }) title!: string;
  @Input({ required: true }) description!: string;
  @Input() confirmLabel: string = APP_STRINGS.common.confirm;
  @Input() cancelLabel: string = APP_STRINGS.common.cancel;
  @Input() destructive = false;
  @Input() loading = false;
  @Input() confirmDisabled = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();
}
