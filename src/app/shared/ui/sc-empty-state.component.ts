import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ScButtonComponent } from './sc-button.component';

@Component({
  selector: 'sc-empty-state',
  imports: [ScButtonComponent],
  template: `
    <div
      class="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center"
    >
      <div
        class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary"
      >
        <span class="material-symbols-rounded text-[24px]" aria-hidden="true">{{
          icon
        }}</span>
      </div>
      <h3 class="text-base font-semibold text-ink">{{ title }}</h3>
      <p class="mt-1 max-w-md text-sm text-text-muted">{{ message }}</p>
      @if (actionLabel) {
        <div class="mt-4">
          <sc-button variant="secondary" (clicked)="action.emit()">
            {{ actionLabel }}
          </sc-button>
        </div>
      }
    </div>
  `,
})
export class ScEmptyStateComponent {
  @Input() icon = 'inbox';
  @Input({ required: true }) title!: string;
  @Input({ required: true }) message!: string;
  @Input() actionLabel = '';
  @Output() action = new EventEmitter<void>();
}
