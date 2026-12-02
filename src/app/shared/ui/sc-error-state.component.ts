import { Component, EventEmitter, Input, Output } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { ScButtonComponent } from './sc-button.component';

@Component({
  selector: 'sc-error-state',
  imports: [ScButtonComponent],
  template: `
    <div
      role="alert"
      class="flex flex-col items-center justify-center rounded-card border border-critical/30 bg-critical-bg/50 px-6 py-8 text-center"
    >
      <div
        class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-critical-bg text-critical"
      >
        <span class="material-symbols-rounded text-[24px]" aria-hidden="true"
          >error</span
        >
      </div>
      <h3 class="text-base font-semibold text-ink">{{ title }}</h3>
      <p class="mt-1 max-w-md text-sm text-ink/80">{{ message }}</p>
      @if (showRetry) {
        <div class="mt-4">
          <sc-button variant="secondary" icon="refresh" (clicked)="retry.emit()">
            {{ strings.common.retry }}
          </sc-button>
        </div>
      }
    </div>
  `,
})
export class ScErrorStateComponent {
  @Input() title = 'No pudimos completar la solicitud';
  @Input() message: string = APP_STRINGS.common.genericError;
  @Input() showRetry = true;
  @Output() retry = new EventEmitter<void>();

  readonly strings = APP_STRINGS;
}
