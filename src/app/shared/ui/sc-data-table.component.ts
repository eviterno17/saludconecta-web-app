import { CommonModule, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ContentChild,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
} from '@angular/core';

export interface ScTableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  alignRight?: boolean;
  numeric?: boolean;
  sortValue?: (row: T) => string | number;
}

@Component({
  selector: 'sc-data-table',
  imports: [CommonModule, NgTemplateOutlet],
  template: `
    <div class="overflow-hidden rounded-card border border-border bg-surface shadow-sm">
      <div class="max-h-[540px] overflow-auto">
        <table class="min-w-full border-collapse text-left text-sm">
          <thead class="sticky top-0 z-10 border-b border-border bg-background text-xs uppercase tracking-wide text-text-muted">
            <tr>
              @if (expandableTemplate) {
                <th class="w-10 px-3 py-3" scope="col">
                  <span class="sr-only">Expandir</span>
                </th>
              }
              @for (col of columns; track col.key) {
                <th
                  scope="col"
                  class="px-4 py-3 font-semibold"
                  [class.text-right]="col.alignRight"
                >
                  @if (col.sortable) {
                    <button
                      type="button"
                      (click)="toggleSort(col)"
                      class="inline-flex items-center gap-1 hover:text-ink"
                    >
                      <span>{{ col.header }}</span>
                      @if (sortKey === col.key) {
                        <span class="material-symbols-rounded text-[16px]" aria-hidden="true">
                          {{ sortDirection === 'asc' ? 'arrow_upward' : 'arrow_downward' }}
                        </span>
                      }
                    </button>
                  } @else {
                    <span>{{ col.header }}</span>
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-border/60">
            @for (row of sortedRows; track trackRow($index, row)) {
              <tr
                class="transition-colors hover:bg-primary-light/30"
                [ngClass]="{ 'bg-primary-light/40': selectedRow === row }"
              >
                @if (expandableTemplate) {
                  <td class="px-3 py-3 align-top">
                    <button
                      type="button"
                      [attr.aria-expanded]="isExpanded($index)"
                      aria-label="Ver detalle de fila"
                      (click)="toggleExpand($index)"
                      class="inline-flex h-7 w-7 items-center justify-center rounded hover:bg-border/40"
                    >
                      <span class="material-symbols-rounded text-[18px]" aria-hidden="true">
                        {{ isExpanded($index) ? 'expand_less' : 'expand_more' }}
                      </span>
                    </button>
                  </td>
                }
                <ng-container
                  *ngTemplateOutlet="rowTemplate; context: { $implicit: row, index: $index }"
                ></ng-container>
              </tr>
              @if (expandableTemplate && isExpanded($index)) {
                <tr class="bg-background/70">
                  <td [attr.colspan]="columns.length + 1" class="px-4 py-3">
                    <ng-container
                      *ngTemplateOutlet="expandableTemplate; context: { $implicit: row }"
                    ></ng-container>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class ScDataTableComponent<T> {
  @Input({ required: true }) columns: ScTableColumn<T>[] = [];
  @Input({ required: true }) rows: T[] = [];
  @Input() selectedRow: T | null = null;
  @Input() trackByFn?: (row: T) => string;
  @ContentChild('scRow', { static: false })
  rowTemplate!: TemplateRef<{ $implicit: T; index: number }>;
  @ContentChild('scExpandable', { static: false })
  expandableTemplate?: TemplateRef<{ $implicit: T }>;
  @Output() rowSelected = new EventEmitter<T>();

  sortKey = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  private expandedIndices = new Set<number>();

  get sortedRows(): T[] {
    if (!this.sortKey) {
      return this.rows;
    }
    const column = this.columns.find((c) => c.key === this.sortKey);
    if (!column || !column.sortValue) {
      return this.rows;
    }
    const extractor = column.sortValue;
    const copy = [...this.rows];
    copy.sort((a, b) => {
      const va = extractor(a);
      const vb = extractor(b);
      if (va === vb) {
        return 0;
      }
      const cmp = va < vb ? -1 : 1;
      return this.sortDirection === 'asc' ? cmp : -cmp;
    });
    return copy;
  }

  toggleSort(column: ScTableColumn<T>): void {
    if (this.sortKey === column.key) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortKey = column.key;
      this.sortDirection = 'asc';
    }
  }

  toggleExpand(index: number): void {
    if (this.expandedIndices.has(index)) {
      this.expandedIndices.delete(index);
    } else {
      this.expandedIndices.add(index);
    }
  }

  isExpanded(index: number): boolean {
    return this.expandedIndices.has(index);
  }

  trackRow(index: number, row: T): string | number {
    return this.trackByFn ? this.trackByFn(row) : index;
  }
}
