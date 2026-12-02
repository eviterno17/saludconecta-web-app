import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { ScButtonComponent } from '../../../../shared/ui';
import {
  AssistantAnswer,
  GlossaryEntry,
} from '../data/clinical-consultation.models';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';

interface ThreadEntry {
  id: string;
  question: string;
  answer: AssistantAnswer | null;
  errorMessage: string | null;
}

@Component({
  selector: 'app-assistant-drawer',
  imports: [CommonModule, FormsModule, ScButtonComponent],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex justify-end bg-ink/40"
        role="dialog"
        aria-modal="true"
        aria-label="Asistente clínico informativo"
      >
        <div
          class="flex h-full w-full max-w-lg flex-col border-l border-border bg-surface shadow-xl"
        >
          <header class="flex items-center justify-between border-b border-border px-5 py-4">
            <div class="flex items-center gap-2">
              <span class="material-symbols-rounded text-[22px] text-primary" aria-hidden="true">
                support_agent
              </span>
              <div>
                <h2 class="text-base font-semibold text-ink">
                  Asistente clínico informativo
                </h2>
                <p class="text-xs text-text-muted">
                  {{ strings.common.assistantDisclaimerFixed }}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar asistente"
              (click)="closed.emit()"
              class="inline-flex h-10 w-10 items-center justify-center rounded-control text-text-muted hover:bg-background"
            >
              <span class="material-symbols-rounded text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          <div class="border-b border-warning/40 bg-warning-bg px-5 py-2.5 text-xs text-warning">
            {{ strings.common.assistantBoundary }}
          </div>

          <div class="flex border-b border-border px-5 text-xs font-medium">
            <button
              type="button"
              (click)="activeView.set('chat')"
              class="border-b-2 px-3 py-2.5"
              [ngClass]="activeView() === 'chat' ? 'border-primary text-primary' : 'border-transparent text-text-muted'"
            >
              Consultas al expediente
            </button>
            <button
              type="button"
              (click)="openGlossary()"
              class="border-b-2 px-3 py-2.5"
              [ngClass]="activeView() === 'glossary' ? 'border-primary text-primary' : 'border-transparent text-text-muted'"
            >
              Glosario clínico
            </button>
          </div>

          @if (activeView() === 'chat') {
            <div class="flex-1 space-y-4 overflow-y-auto p-5">
              @if (thread().length === 0) {
                <div class="space-y-3">
                  <p class="text-xs text-text-muted">
                    Consulte datos registrados del paciente actual con trazabilidad directa a su fuente:
                  </p>
                  <div class="flex flex-wrap gap-2">
                    @for (preset of presets; track preset) {
                      <button
                        type="button"
                        (click)="usePreset(preset)"
                        class="rounded-chip border border-border bg-background px-3 py-1.5 text-xs text-ink hover:border-primary hover:bg-primary-light"
                      >
                        {{ preset }}
                      </button>
                    }
                  </div>
                </div>
              }

              @for (item of thread(); track item.id) {
                <div class="space-y-2">
                  <div class="ml-8 rounded-card bg-primary px-3.5 py-2.5 text-sm text-white">
                    {{ item.question }}
                  </div>

                  @if (item.errorMessage) {
                    <div class="mr-8 rounded-card border border-warning bg-warning-bg p-3 text-xs text-warning">
                      {{ item.errorMessage }}
                    </div>
                  } @else {
                    @if (item.answer; as ans) {
                      <div class="mr-8 space-y-2 rounded-card border border-border bg-background p-3.5 text-sm text-ink">
                        <div class="flex items-center gap-2 text-xs">
                          <span
                            class="rounded-chip px-2 py-0.5 font-medium"
                            [ngClass]="ans.status === 'ANSWERED' ? 'bg-success-bg text-success' : ans.status === 'OUT_OF_SCOPE' ? 'bg-warning-bg text-warning' : 'bg-info-bg text-info'"
                          >
                            {{ statusLabel(ans.status) }}
                          </span>
                        </div>
                        <p class="whitespace-pre-line leading-relaxed">{{ ans.answer }}</p>

                        @if (ans.sources.length > 0) {
                          <div class="space-y-1 border-t border-border/60 pt-2">
                            <p class="text-xs font-medium text-text-muted">Fuentes citadas:</p>
                            <div class="flex flex-wrap gap-1.5">
                              @for (src of ans.sources; track src.recordId) {
                                <button
                                  type="button"
                                  (click)="sourceSelected.emit(src.recordId)"
                                  class="inline-flex items-center gap-1 rounded-control border border-primary/30 bg-surface px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary-light"
                                >
                                  <span class="material-symbols-rounded text-[14px]" aria-hidden="true">
                                    info
                                  </span>
                                  <span>{{ src.label }}</span>
                                </button>
                              }
                            </div>
                          </div>
                        }
                      </div>
                    }
                  }
                </div>
              }
            </div>

            <form
              (ngSubmit)="sendQuestion()"
              class="border-t border-border bg-surface p-4"
            >
              <label for="assistant-input" class="sr-only">
                Escriba su pregunta sobre el paciente
              </label>
              <div class="flex gap-2">
                <input
                  id="assistant-input"
                  name="question"
                  type="text"
                  maxlength="500"
                  [(ngModel)]="questionText"
                  placeholder="Ej. ¿Qué alergias registradas tiene?"
                  class="h-[44px] flex-1 rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
                <sc-button
                  type="submit"
                  variant="primary"
                  icon="send"
                  [loading]="sending()"
                  [disabled]="!questionText.trim()"
                >
                  Enviar
                </sc-button>
              </div>
            </form>
          } @else {
            <div class="flex-1 space-y-4 overflow-y-auto p-5">
              <div class="flex gap-2">
                <input
                  type="text"
                  [(ngModel)]="glossaryQuery"
                  placeholder="Buscar término clínico..."
                  aria-label="Buscar término en el glosario"
                  class="h-[40px] flex-1 rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
                <sc-button variant="secondary" icon="search" (clicked)="searchGlossary()">
                  Buscar
                </sc-button>
              </div>

              @if (glossaryLoading()) {
                <p class="text-xs text-text-muted">Consultando glosario...</p>
              } @else if (glossaryEntries().length === 0) {
                <p class="text-xs text-text-muted">No se encontraron definiciones para esa búsqueda.</p>
              } @else {
                <ul class="space-y-3">
                  @for (entry of glossaryEntries(); track entry.term) {
                    <li class="rounded-control border border-border bg-background p-3">
                      <h3 class="text-sm font-semibold text-ink">{{ entry.term }}</h3>
                      <p class="mt-1 text-xs text-ink">{{ entry.definition }}</p>
                      @if (entry.synonyms && entry.synonyms.length > 0) {
                        <p class="mt-1 text-xs text-text-muted">
                          También conocido como: {{ entry.synonyms.join(', ') }}
                        </p>
                      }
                    </li>
                  }
                </ul>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class AssistantDrawerComponent {
  private readonly repo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  readonly strings = APP_STRINGS;

  @Input() open = false;
  @Input() patientId = '';
  @Output() closed = new EventEmitter<void>();
  @Output() sourceSelected = new EventEmitter<string>();

  readonly presets = [
    '¿Qué alergias registradas tiene?',
    '¿Cuál es la última glucosa?',
    '¿Qué medicamentos activos toma?',
  ];

  readonly activeView = signal<'chat' | 'glossary'>('chat');
  readonly thread = signal<ThreadEntry[]>([]);
  readonly sending = signal(false);

  questionText = '';
  glossaryQuery = '';
  readonly glossaryEntries = signal<GlossaryEntry[]>([]);
  readonly glossaryLoading = signal(false);

  usePreset(text: string): void {
    this.questionText = text;
    void this.sendQuestion();
  }

  async sendQuestion(): Promise<void> {
    const q = this.questionText.trim();
    if (!q || !this.patientId || this.sending()) {
      return;
    }
    this.questionText = '';
    this.sending.set(true);
    const id = `${Date.now()}-${Math.random()}`;
    try {
      const answer = await firstValueFrom(
        this.repo.askAssistant({
          question: q,
          patientId: this.patientId,
        }),
      );
      this.thread.update((list) => [
        ...list,
        { id, question: q, answer, errorMessage: null },
      ]);
    } catch (err) {
      const parsed = parseApiError(err);
      const msg =
        parsed.status === 503
          ? 'El asistente no está disponible temporalmente. Puede continuar revisando las pestañas del expediente.'
          : parsed.message;
      this.thread.update((list) => [
        ...list,
        { id, question: q, answer: null, errorMessage: msg },
      ]);
    } finally {
      this.sending.set(false);
    }
  }

  openGlossary(): void {
    this.activeView.set('glossary');
    if (this.glossaryEntries().length === 0) {
      void this.searchGlossary();
    }
  }

  async searchGlossary(): Promise<void> {
    this.glossaryLoading.set(true);
    try {
      const list = await firstValueFrom(
        this.repo.getGlossary(this.glossaryQuery),
      );
      this.glossaryEntries.set(list);
    } catch {
      this.glossaryEntries.set([]);
    } finally {
      this.glossaryLoading.set(false);
    }
  }

  statusLabel(status: AssistantAnswer['status']): string {
    switch (status) {
      case 'ANSWERED':
        return 'Respuesta basada en registros';
      case 'OUT_OF_SCOPE':
        return 'Fuera de alcance';
      case 'INSUFFICIENT_DATA':
        return 'Sin datos suficientes';
    }
  }
}
