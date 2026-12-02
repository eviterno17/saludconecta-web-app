import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

export type ScButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

@Component({
  selector: 'sc-button',
  imports: [CommonModule],
  template: `
    <span [attr.title]="disabled && disabledReason ? disabledReason : null">
      <button
        [type]="type"
        [disabled]="disabled || loading"
        [attr.aria-busy]="loading ? 'true' : null"
        [attr.aria-label]="ariaLabel || null"
        (click)="onClick()"
        class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-55"
        [ngClass]="buttonClasses"
      >
        @if (loading) {
          <span
            class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          ></span>
        } @else if (icon) {
          <span class="material-symbols-rounded text-[18px]" aria-hidden="true">{{
            icon
          }}</span>
        }
        <span><ng-content /></span>
      </button>
    </span>
    @if (disabled && disabledReason) {
      <span class="sr-only">{{ disabledReason }}</span>
    }
  `,
})
export class ScButtonComponent {
  @Input() variant: ScButtonVariant = 'primary';
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
  @Input() icon = '';
  @Input() loading = false;
  @Input() disabled = false;
  @Input() disabledReason = '';
  @Input() fullWidth = false;
  @Input() ariaLabel = '';
  @Output() clicked = new EventEmitter<void>();

  get buttonClasses(): string {
    const widthClass = this.fullWidth ? 'w-full' : '';
    const variantClass = {
      primary: 'bg-primary text-white hover:bg-primary-dark',
      secondary:
        'border border-border bg-surface text-ink hover:bg-background',
      tertiary: 'bg-transparent text-primary hover:bg-primary-light',
      destructive:
        'border border-critical/30 bg-critical text-white hover:bg-critical/90',
    }[this.variant];
    return `${variantClass} ${widthClass}`;
  }

  onClick(): void {
    if (!this.disabled && !this.loading) {
      this.clicked.emit();
    }
  }
}
