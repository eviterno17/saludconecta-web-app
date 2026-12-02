import { Component, Input } from '@angular/core';

@Component({
  selector: 'sc-skeleton',
  template: `
    <div class="flex animate-pulse flex-col gap-3" role="status" aria-label="Cargando contenido">
      @for (row of rowArray; track row) {
        <div class="rounded-card border border-border/50 bg-surface p-4">
          <div class="h-4 w-1/3 rounded bg-border/60"></div>
          <div class="mt-3 h-3 w-3/4 rounded bg-border/50"></div>
          <div class="mt-2 h-3 w-1/2 rounded bg-border/40"></div>
        </div>
      }
    </div>
  `,
})
export class ScSkeletonComponent {
  @Input() rows = 3;

  get rowArray(): number[] {
    return Array.from({ length: Math.max(1, this.rows) }, (_, i) => i);
  }
}
