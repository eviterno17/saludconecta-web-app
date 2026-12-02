import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { formatScDate } from '../pipes/sc-date.pipe';
import { formatScValueUnit } from '../pipes/sc-value-unit.pipe';

export interface TrendChartPoint {
  value: number;
  effectiveAt: string;
  establishmentName: string;
}

interface ProjectedPoint {
  x: number;
  y: number;
  point: TrendChartPoint;
  dateLabel: string;
  valueLabel: string;
}

@Component({
  selector: 'sc-trend-chart',
  imports: [CommonModule],
  template: `
    <div class="rounded-card border border-border bg-surface p-4 shadow-sm">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-base font-semibold text-ink">{{ title }}</h3>
          <p class="text-xs text-text-muted">
            Unidad: {{ unit || '—' }}
            @if (hasReferenceBand) {
              · Rango de referencia: {{ referenceLow }} – {{ referenceHigh }} {{ unit }}
            }
          </p>
        </div>
        @if (activePoint) {
          <div
            class="rounded-control border border-primary/30 bg-primary-light px-3 py-1.5 text-xs text-ink"
          >
            <span class="sc-tabular font-semibold text-primary">
              {{ activePoint.valueLabel }}
            </span>
            <span class="text-text-muted">
              · {{ activePoint.dateLabel }} · {{ activePoint.point.establishmentName }}
            </span>
          </div>
        }
      </div>

      @if (projected.length === 0) {
        <p class="py-8 text-center text-sm text-text-muted">
          Todavía no hay suficientes puntos para mostrar la tendencia.
        </p>
      } @else {
        <svg
          [attr.viewBox]="'0 0 ' + width + ' ' + height"
          class="h-64 w-full overflow-visible"
          role="img"
          [attr.aria-label]="'Tendencia de ' + title"
        >
          @if (bandRect) {
            <rect
              [attr.x]="padLeft"
              [attr.y]="bandRect.y"
              [attr.width]="plotWidth"
              [attr.height]="bandRect.height"
              fill="#E2E8F0"
              opacity="0.7"
            />
          }

          <line
            [attr.x1]="padLeft"
            [attr.y1]="padTop + plotHeight"
            [attr.x2]="padLeft + plotWidth"
            [attr.y2]="padTop + plotHeight"
            stroke="#CBD2D9"
            stroke-width="1"
          />

          <text
            [attr.x]="padLeft - 8"
            [attr.y]="padTop + 4"
            text-anchor="end"
            class="fill-text-muted text-[11px]"
          >
            {{ maxDomainLabel }}
          </text>
          <text
            [attr.x]="padLeft - 8"
            [attr.y]="padTop + plotHeight"
            text-anchor="end"
            class="fill-text-muted text-[11px]"
          >
            {{ minDomainLabel }}
          </text>

          @if (polylinePoints) {
            <polyline
              [attr.points]="polylinePoints"
              fill="none"
              stroke="#0B5A8C"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          }

          @for (item of projected; track item.point.effectiveAt + $index) {
            <g>
              <circle
                [attr.cx]="item.x"
                [attr.cy]="item.y"
                [attr.r]="activeIndex === $index ? 6.5 : 4.5"
                fill="#FFFFFF"
                stroke="#0B5A8C"
                stroke-width="2.5"
                tabindex="0"
                class="cursor-pointer outline-none"
                [attr.aria-label]="item.valueLabel + ' el ' + item.dateLabel + ' en ' + item.point.establishmentName"
                (mouseenter)="activeIndex = $index"
                (focus)="activeIndex = $index"
                (click)="activeIndex = $index"
              />
              <text
                [attr.x]="item.x"
                [attr.y]="height - 6"
                text-anchor="middle"
                class="fill-text-muted text-[10px]"
              >
                {{ item.dateLabel }}
              </text>
            </g>
          }
        </svg>
      }
    </div>
  `,
})
export class ScTrendChartComponent {
  @Input({ required: true }) title!: string;
  @Input() unit = '';
  @Input() referenceLow?: number | null;
  @Input() referenceHigh?: number | null;
  @Input() points: TrendChartPoint[] = [];

  readonly width = 640;
  readonly height = 240;
  readonly padLeft = 48;
  readonly padRight = 32;
  readonly padTop = 18;
  readonly padBottom = 34;

  activeIndex = 0;

  get plotWidth(): number {
    return this.width - this.padLeft - this.padRight;
  }

  get plotHeight(): number {
    return this.height - this.padTop - this.padBottom;
  }

  get hasReferenceBand(): boolean {
    return (
      this.referenceLow !== null &&
      this.referenceLow !== undefined &&
      this.referenceHigh !== null &&
      this.referenceHigh !== undefined
    );
  }

  private get domain(): { min: number; max: number } {
    const values = this.points.map((p) => p.value);
    if (this.hasReferenceBand) {
      values.push(this.referenceLow!, this.referenceHigh!);
    }
    if (values.length === 0) {
      return { min: 0, max: 100 };
    }
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const padding = rawMax === rawMin ? Math.max(10, rawMax * 0.1) : (rawMax - rawMin) * 0.15;
    return {
      min: Math.max(0, Math.floor(rawMin - padding)),
      max: Math.ceil(rawMax + padding),
    };
  }

  get minDomainLabel(): string {
    return String(this.domain.min);
  }

  get maxDomainLabel(): string {
    return String(this.domain.max);
  }

  private yForValue(val: number): number {
    const { min, max } = this.domain;
    const span = max - min || 1;
    const ratio = (val - min) / span;
    return this.padTop + this.plotHeight - ratio * this.plotHeight;
  }

  get bandRect(): { y: number; height: number } | null {
    if (!this.hasReferenceBand || this.points.length === 0) {
      return null;
    }
    const topY = this.yForValue(this.referenceHigh!);
    const bottomY = this.yForValue(this.referenceLow!);
    return {
      y: topY,
      height: Math.max(2, bottomY - topY),
    };
  }

  get projected(): ProjectedPoint[] {
    if (this.points.length === 0) {
      return [];
    }
    const ordered = [...this.points].sort(
      (a, b) =>
        new Date(a.effectiveAt).getTime() - new Date(b.effectiveAt).getTime(),
    );
    const count = ordered.length;
    return ordered.map((point, idx) => {
      const x =
        count === 1
          ? this.padLeft + this.plotWidth / 2
          : this.padLeft + (idx / (count - 1)) * this.plotWidth;
      const y = this.yForValue(point.value);
      return {
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        point,
        dateLabel: formatScDate(point.effectiveAt),
        valueLabel: formatScValueUnit(point.value, this.unit),
      };
    });
  }

  get polylinePoints(): string {
    return this.projected.map((p) => `${p.x},${p.y}`).join(' ');
  }

  get activePoint(): ProjectedPoint | null {
    const items = this.projected;
    if (items.length === 0) {
      return null;
    }
    const safeIdx = Math.min(Math.max(0, this.activeIndex), items.length - 1);
    return items[safeIdx];
  }
}
