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
import { DocumentType, Establishment } from '../../../core/models/clinical.models';
import { ScButtonComponent } from '../../../shared/ui';
import { ProfessionType, ProfessionalAccount } from '../data/admin.models';
import { ADMIN_REPOSITORY } from '../data/admin.repository';

@Component({
  selector: 'app-register-professional-modal',
  imports: [CommonModule, FormsModule, ScButtonComponent],
  template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reg-prof-title"
      >
        <div class="w-full max-w-xl rounded-card border border-border bg-surface p-6 shadow-xl">
          <div class="flex items-center justify-between border-b border-border/60 pb-3">
            <h2 id="reg-prof-title" class="text-lg font-semibold text-ink">
              Registrar profesional de salud
            </h2>
            <button
              type="button"
              aria-label="Cerrar modal"
              (click)="closed.emit()"
              class="inline-flex h-9 w-9 items-center justify-center rounded-control text-text-muted hover:bg-background"
            >
              <span class="material-symbols-rounded text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>

          <form (ngSubmit)="submit()" class="mt-4 space-y-4">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label for="rp-doctype" class="mb-1 block text-xs font-medium text-text-muted">
                  Tipo de documento
                </label>
                <select
                  id="rp-doctype"
                  name="documentType"
                  [(ngModel)]="documentType"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                >
                  <option value="DNI">DNI</option>
                  <option value="CE">CE</option>
                  <option value="PASSPORT">Pasaporte</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label for="rp-docnum" class="mb-1 block text-xs font-medium text-text-muted">
                  Número de documento
                </label>
                <input
                  id="rp-docnum"
                  name="documentNumber"
                  type="text"
                  required
                  [(ngModel)]="documentNumber"
                  placeholder="Ej. 40123456"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="rp-firstnames" class="mb-1 block text-xs font-medium text-text-muted">
                  Nombres
                </label>
                <input
                  id="rp-firstnames"
                  name="firstNames"
                  type="text"
                  required
                  [(ngModel)]="firstNames"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label for="rp-lastnames" class="mb-1 block text-xs font-medium text-text-muted">
                  Apellidos
                </label>
                <input
                  id="rp-lastnames"
                  name="lastNames"
                  type="text"
                  required
                  [(ngModel)]="lastNames"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="rp-email" class="mb-1 block text-xs font-medium text-text-muted">
                  Correo institucional
                </label>
                <input
                  id="rp-email"
                  name="email"
                  type="email"
                  required
                  [(ngModel)]="email"
                  placeholder="nombre.apellido@minsa.gob.pe"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label for="rp-prof" class="mb-1 block text-xs font-medium text-text-muted">
                  Profesión
                </label>
                <select
                  id="rp-prof"
                  name="profession"
                  [(ngModel)]="profession"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                >
                  <option value="PHYSICIAN">Médico</option>
                  <option value="NURSE">Enfermero(a)</option>
                  <option value="OBSTETRICIAN">Obstetra</option>
                  <option value="DENTIST">Odontólogo(a)</option>
                  <option value="PSYCHOLOGIST">Psicólogo(a)</option>
                  <option value="NUTRITIONIST">Nutricionista</option>
                  <option value="OTHER">Otro profesional</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="rp-est" class="mb-1 block text-xs font-medium text-text-muted">
                  Establecimiento asignado
                </label>
                <select
                  id="rp-est"
                  name="establishmentId"
                  [(ngModel)]="establishmentId"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                >
                  <option value="">Seleccione establecimiento</option>
                  @for (est of establishments; track est.establishmentId) {
                    <option [value]="est.establishmentId">
                      {{ est.name }} ({{ est.level }})
                    </option>
                  }
                </select>
              </div>
              <div>
                <label for="rp-pass" class="mb-1 block text-xs font-medium text-text-muted">
                  Contraseña temporal (mín. 8 caracteres)
                </label>
                <input
                  id="rp-pass"
                  name="temporaryPassword"
                  type="password"
                  required
                  minlength="8"
                  [(ngModel)]="temporaryPassword"
                  class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            @if (error()) {
              <p class="rounded-control border border-critical bg-critical-bg px-3 py-2 text-xs text-critical">
                {{ error() }}
              </p>
            }

            <div class="flex justify-end gap-2 border-t border-border/60 pt-4">
              <sc-button variant="secondary" (clicked)="closed.emit()">
                Cancelar
              </sc-button>
              <sc-button
                type="submit"
                variant="primary"
                icon="person_add"
                [loading]="submitting()"
              >
                Registrar cuenta
              </sc-button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class RegisterProfessionalModalComponent {
  private readonly repo = inject(ADMIN_REPOSITORY);

  @Input() open = false;
  @Input() establishments: Establishment[] = [];
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<ProfessionalAccount>();

  documentType: DocumentType = 'DNI';
  documentNumber = '';
  firstNames = '';
  lastNames = '';
  email = '';
  profession: ProfessionType = 'PHYSICIAN';
  establishmentId = '';
  temporaryPassword = '';

  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  async submit(): Promise<void> {
    if (
      !this.documentNumber.trim() ||
      !this.firstNames.trim() ||
      !this.lastNames.trim() ||
      !this.email.trim() ||
      !this.establishmentId ||
      this.temporaryPassword.length < 8
    ) {
      this.error.set(
        'Complete todos los campos obligatorios y una contraseña temporal de al menos 8 caracteres.',
      );
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      const account = await firstValueFrom(
        this.repo.registerProfessional({
          documentType: this.documentType,
          documentNumber: this.documentNumber.trim(),
          firstNames: this.firstNames.trim(),
          lastNames: this.lastNames.trim(),
          email: this.email.trim(),
          profession: this.profession,
          establishmentId: this.establishmentId,
          temporaryPassword: this.temporaryPassword,
        }),
      );
      this.resetForm();
      this.created.emit(account);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.submitting.set(false);
    }
  }

  private resetForm(): void {
    this.documentNumber = '';
    this.firstNames = '';
    this.lastNames = '';
    this.email = '';
    this.temporaryPassword = '';
  }
}
