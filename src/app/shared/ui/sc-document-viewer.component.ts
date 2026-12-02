import { CommonModule } from '@angular/common';
import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  inject,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { APP_STRINGS } from '../../core/l10n/app-strings';
import { ScDateTimePipe } from '../pipes/sc-date-time.pipe';
import { ScSkeletonComponent } from './sc-skeleton.component';

@Component({
  selector: 'sc-document-viewer',
  imports: [CommonModule, ScDateTimePipe, ScSkeletonComponent],
  template: `
    <div class="rounded-card border border-border bg-surface p-4 shadow-sm">
      <header class="mb-4 border-b border-border/60 pb-3">
        <h3 class="text-base font-semibold text-ink">{{ title }}</h3>
        <div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
          @if (establishmentName) {
            <span>{{ establishmentName }}</span>
          }
          @if (recordedAt) {
            <span>· {{ recordedAt | scDateTime }}</span>
          }
          @if (author) {
            <span>· {{ author }}</span>
          }
          <span>· {{ contentType }}</span>
        </div>
      </header>

      @if (loading) {
        <sc-skeleton [rows]="2"></sc-skeleton>
      } @else if (errorMessage) {
        <div
          class="flex items-center gap-2 rounded-control bg-warning-bg p-4 text-sm text-warning"
        >
          <span class="material-symbols-rounded text-[20px]" aria-hidden="true"
            >cloud_off</span
          >
          <span>{{ errorMessage }}</span>
        </div>
      } @else if (!contentAvailable || !safeUrl) {
        <div
          class="flex items-center gap-2 rounded-control bg-background p-4 text-sm text-text-muted"
        >
          <span class="material-symbols-rounded text-[20px]" aria-hidden="true"
            >description</span
          >
          <span>{{ strings.common.documentUnavailable }}</span>
        </div>
      } @else if (isImage) {
        <div class="flex justify-center overflow-auto rounded-control border border-border bg-background p-2">
          <img
            [src]="safeUrl"
            [alt]="title"
            class="max-h-[540px] w-auto object-contain"
          />
        </div>
      } @else {
        <iframe
          [src]="safeUrl"
          [title]="title"
          class="h-[540px] w-full rounded-control border border-border"
        ></iframe>
      }
    </div>
  `,
})
export class ScDocumentViewerComponent implements OnChanges, OnDestroy {
  private readonly sanitizer = inject(DomSanitizer);

  @Input({ required: true }) title!: string;
  @Input() establishmentName = '';
  @Input() recordedAt?: string | null;
  @Input() author?: string | null;
  @Input() contentType = 'application/pdf';
  @Input() contentAvailable = true;
  @Input() blob: Blob | null = null;
  @Input() loading = false;
  @Input() errorMessage = '';

  readonly strings = APP_STRINGS;
  safeUrl: SafeResourceUrl | null = null;
  private rawObjectUrl: string | null = null;

  get isImage(): boolean {
    return this.contentType.startsWith('image/');
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['blob']) {
      this.revokeCurrentUrl();
      if (this.blob) {
        this.rawObjectUrl = URL.createObjectURL(this.blob);
        this.safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
          this.rawObjectUrl,
        );
      } else {
        this.safeUrl = null;
      }
    }
  }

  ngOnDestroy(): void {
    this.revokeCurrentUrl();
  }

  private revokeCurrentUrl(): void {
    if (this.rawObjectUrl) {
      URL.revokeObjectURL(this.rawObjectUrl);
      this.rawObjectUrl = null;
    }
  }
}
