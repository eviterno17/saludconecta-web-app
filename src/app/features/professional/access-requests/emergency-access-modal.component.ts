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
import { ScConfirmDialogComponent } from '../../../shared/ui';
import {
  EmergencyAccessItem,
  EmergencyReason,
  PatientSearchResult,
} from './data/consent-professional.models';
import { CONSENT_PROFESSIONAL_REPOSITORY } from './data/consent-professional.repository';

const EMERGENCY_REASONS: { value: EmergencyReason; label: string }[] = [
  { value: 'UNCONSCIOUS_PATIENT', label: 'Paciente inconsciente' },
  { value: 'LIFE_THREATENING', label: 'Riesgo vital inmediato' },
  { value: 'UNABLE_TO_CONSENT', label: 'Incapacidad temporal para consentir' },
  { value: 'OTHER', label: 'Otra situación de emergencia clínica' },
];

@Component({
  selector: 'app-emergency-access-modal',
  imports: [CommonModule, FormsModule, ScConfirmDialogComponent],
  template: `
    <sc-confirm-dialog
      [open]="open"
      [destructive]="true"
      title="Activar acceso de emergencia"
      description="Este acceso queda registrado, se notifica al paciente y será revisado por un administrador."
      confirmLabel="Activar acceso de emergencia"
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
          <label for="ea-reason" class="mb-1 block text-xs font-semibold text-ink">
            Motivo de emergencia
          </label>
          <select
            id="ea-reason"
            [(ngModel)]="reason"
            class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink"
          >
            @for (opt of reasons; track opt.value) {
              <option [value]="opt.value">{{ opt.label }}</option>
            }
          </select>
        </div>

        <div>
          <label for="ea-justification" class="mb-1 block text-xs font-semibold text-ink">
            Justificación clínica (mínimo 20 caracteres)
          </label>
          <textarea
            id="ea-justification"
            rows="3"
            [(ngModel)]="justification"
            placeholder="Describa la urgencia médica que exige acceso inmediato..."
            class="w-full rounded-control border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
          ></textarea>
          <p class="mt-1 text-xs text-text-muted">
            {{ justification.trim().length }} / 20 caracteres mínimos
          </p>
        </div>

        <div>
          <label for="ea-password" class="mb-1 block text-xs font-semibold text-ink">
            Confirme su contraseña
          </label>
          <input
            id="ea-password"
            type="password"
            [(ngModel)]="password"
            autocomplete="current-password"
            class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
          />
        </div>
      </div>
    </sc-confirm-dialog>
  `,
})
export class EmergencyAccessModalComponent {
  private readonly repo = inject(CONSENT_PROFESSIONAL_REPOSITORY);

  @Input() open = false;
  @Input() patient: PatientSearchResult | null = null;
  @Output() activated = new EventEmitter<EmergencyAccessItem>();
  @Output() cancelled = new EventEmitter<void>();

  readonly reasons = EMERGENCY_REASONS;
  reason: EmergencyReason = 'LIFE_THREATENING';
  justification = '';
  password = '';
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  get isValid(): boolean {
    return (
      !!this.patient?.patientId &&
      this.justification.trim().length >= 20 &&
      this.password.length >= 4
    );
  }

  async submit(): Promise<void> {
    if (!this.isValid || !this.patient?.patientId) {
      return;
    }
    this.errorMessage.set(null);
    this.submitting.set(true);
    try {
      const created = await firstValueFrom(
        this.repo.createEmergencyAccess({
          patientId: this.patient.patientId,
          reason: this.reason,
          justification: this.justification.trim(),
          password: this.password,
        }),
      );
      this.justification = '';
      this.password = '';
      this.activated.emit(created);
    } catch (error) {
      this.errorMessage.set(parseApiError(error).message);
    } finally {
      this.submitting.set(false);
    }
  }
}
