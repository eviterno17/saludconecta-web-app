import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { APP_STRINGS } from '../../../core/l10n/app-strings';
import { ClinicalCategory } from '../../../core/models/clinical.models';
import { ScConfirmDialogComponent } from '../../../shared/ui';
import {
  AccessPurpose,
  AccessRequestItem,
  PatientSearchResult,
} from './data/consent-professional.models';
import { CONSENT_PROFESSIONAL_REPOSITORY } from './data/consent-professional.repository';

const ALL_CATEGORIES: { value: ClinicalCategory; label: string }[] = [
  { value: 'ALLERGIES', label: APP_STRINGS.categories.ALLERGIES },
  { value: 'CONDITIONS', label: APP_STRINGS.categories.CONDITIONS },
  { value: 'MEDICATIONS', label: APP_STRINGS.categories.MEDICATIONS },
  { value: 'OBSERVATIONS', label: APP_STRINGS.categories.OBSERVATIONS },
  { value: 'ENCOUNTERS', label: APP_STRINGS.categories.ENCOUNTERS },
  { value: 'DOCUMENTS', label: APP_STRINGS.categories.DOCUMENTS },
];

const VALIDITY_OPTIONS: { hours: number; label: string }[] = [
  { hours: 24, label: '24 horas' },
  { hours: 72, label: '72 horas' },
  { hours: 168, label: '7 días' },
  { hours: 720, label: '30 días' },
];

@Component({
  selector: 'app-request-access-modal',
  imports: [CommonModule, FormsModule, ScConfirmDialogComponent],
  template: `
    <sc-confirm-dialog
      [open]="open"
      title="Solicitar acceso al historial"
      [description]="patientLabel"
      confirmLabel="Enviar solicitud"
      [loading]="submitting()"
      [confirmDisabled]="!isValid"
      (confirmed)="submit()"
      (cancelled)="cancelled.emit()"
    >
      <div class="space-y-4">
        @if (errorMessage()) {
          <div
            role="alert"
            class="rounded-control border border-critical/40 bg-critical-bg p-3 text-xs text-critical"
          >
            {{ errorMessage() }}
          </div>
        }

        <div>
          <label for="req-purpose" class="mb-1 block text-xs font-semibold text-ink">
            Finalidad
          </label>
          <select
            id="req-purpose"
            [(ngModel)]="purpose"
            class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="CONSULTATION">Consulta clínica</option>
            <option value="REFERRAL">Referencia / interconsulta</option>
          </select>
        </div>

        <div>
          <span class="mb-1.5 block text-xs font-semibold text-ink">
            Datos solicitados
          </span>
          <div class="grid grid-cols-2 gap-2">
            @for (cat of categories; track cat.value) {
              <label
                class="flex items-center gap-2 rounded-control border border-border/70 px-2.5 py-2 text-xs text-ink"
              >
                <input
                  type="checkbox"
                  [checked]="selectedCategories.has(cat.value)"
                  (change)="toggleCategory(cat.value)"
                  class="h-4 w-4 accent-primary"
                />
                <span>{{ cat.label }}</span>
              </label>
            }
          </div>
        </div>

        <div>
          <label for="req-validity" class="mb-1 block text-xs font-semibold text-ink">
            Vigencia solicitada
          </label>
          <select
            id="req-validity"
            [(ngModel)]="validityHours"
            class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink"
          >
            @for (opt of validityOptions; track opt.hours) {
              <option [ngValue]="opt.hours">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div>
          <label for="req-justification" class="mb-1 block text-xs font-semibold text-ink">
            Justificación clínica (mínimo 10 caracteres)
          </label>
          <textarea
            id="req-justification"
            rows="3"
            [(ngModel)]="justification"
            placeholder="Indique el motivo asistencial de la solicitud..."
            class="w-full rounded-control border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
          ></textarea>
          <p class="mt-1 text-xs text-text-muted">
            {{ justification.trim().length }} / 10 caracteres mínimos
          </p>
        </div>
      </div>
    </sc-confirm-dialog>
  `,
})
export class RequestAccessModalComponent {
  private readonly repo = inject(CONSENT_PROFESSIONAL_REPOSITORY);

  @Input() open = false;
  @Input() patient: PatientSearchResult | null = null;
  @Output() submitted = new EventEmitter<AccessRequestItem>();
  @Output() cancelled = new EventEmitter<void>();

  readonly categories = ALL_CATEGORIES;
  readonly validityOptions = VALIDITY_OPTIONS;
  purpose: AccessPurpose = 'CONSULTATION';
  validityHours = 72;
  justification = '';
  selectedCategories = new Set<ClinicalCategory>([
    'ALLERGIES',
    'CONDITIONS',
    'MEDICATIONS',
    'OBSERVATIONS',
  ]);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  get patientLabel(): string {
    if (!this.patient) {
      return '';
    }
    return `Paciente: ${this.patient.fullName} (${this.patient.maskedDocument})`;
  }

  get isValid(): boolean {
    return (
      !!this.patient?.patientId &&
      this.selectedCategories.size > 0 &&
      this.justification.trim().length >= 10
    );
  }

  toggleCategory(category: ClinicalCategory): void {
    if (this.selectedCategories.has(category)) {
      this.selectedCategories.delete(category);
    } else {
      this.selectedCategories.add(category);
    }
  }

  async submit(): Promise<void> {
    if (!this.isValid || !this.patient?.patientId) {
      return;
    }
    this.errorMessage.set(null);
    this.submitting.set(true);
    try {
      const created = await firstValueFrom(
        this.repo.createAccessRequest({
          patientId: this.patient.patientId,
          purpose: this.purpose,
          scope: Array.from(this.selectedCategories),
          validityHours: this.validityHours,
          justification: this.justification.trim(),
        }),
      );
      this.justification = '';
      this.submitted.emit(created);
    } catch (error) {
      this.errorMessage.set(parseApiError(error).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
