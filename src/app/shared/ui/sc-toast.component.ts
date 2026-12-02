import { CommonModule } from '@angular/common';
import { Component, Injectable, inject, signal } from '@angular/core';

export type ToastTone = 'success' | 'warning' | 'critical' | 'info';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

@Injectable({ providedIn: 'root' })
export class ScToastService {
  private readonly itemsSignal = signal<ToastItem[]>([]);
  private nextId = 1;

  readonly items = this.itemsSignal.asReadonly();

  show(message: string, tone: ToastTone = 'info', durationMs = 4000): void {
    const id = this.nextId++;
    this.itemsSignal.update((current) => [...current, { id, message, tone }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
  }

  dismiss(id: number): void {
    this.itemsSignal.update((current) => current.filter((t) => t.id !== id));
  }
}

@Component({
  selector: 'sc-toast-container',
  imports: [CommonModule],
  template: `
    <div
      aria-live="polite"
      aria-atomic="true"
      class="pointer-events-none fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
    >
      @for (toast of toastService.items(); track toast.id) {
        <div
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-card border bg-surface px-4 py-3 text-sm shadow-lg"
          [ngClass]="toneBorderClass(toast.tone)"
        >
          <div class="flex items-start gap-2">
            <span
              class="material-symbols-rounded mt-0.5 text-[18px]"
              [ngClass]="toneIconClass(toast.tone)"
              aria-hidden="true"
              >{{ toneIcon(toast.tone) }}</span
            >
            <span class="font-medium text-ink">{{ toast.message }}</span>
          </div>
          <button
            type="button"
            aria-label="Cerrar aviso"
            (click)="toastService.dismiss(toast.id)"
            class="rounded p-0.5 text-text-muted hover:text-ink"
          >
            <span class="material-symbols-rounded text-[16px]" aria-hidden="true"
              >close</span
            >
          </button>
        </div>
      }
    </div>
  `,
})
export class ScToastContainerComponent {
  readonly toastService = inject(ScToastService);

  toneBorderClass(tone: ToastTone): string {
    return {
      success: 'border-success/40',
      warning: 'border-warning/40',
      critical: 'border-critical/40',
      info: 'border-primary/40',
    }[tone];
  }

  toneIconClass(tone: ToastTone): string {
    return {
      success: 'text-success',
      warning: 'text-warning',
      critical: 'text-critical',
      info: 'text-primary',
    }[tone];
  }

  toneIcon(tone: ToastTone): string {
    return {
      success: 'task_alt',
      warning: 'warning',
      critical: 'error',
      info: 'info',
    }[tone];
  }
}
