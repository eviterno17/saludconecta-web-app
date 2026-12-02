import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthStore } from '../../../core/auth/auth.store';
import { parseApiError } from '../../../core/http/api-error';
import { APP_STRINGS } from '../../../core/l10n/app-strings';
import {
  ScButtonComponent,
  ScSkeletonComponent,
  ScToastService,
} from '../../../shared/ui';

@Component({
  selector: 'app-profile-page',
  imports: [CommonModule, FormsModule, ScButtonComponent, ScSkeletonComponent],
  template: `
    <div class="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 class="text-2xl font-semibold text-ink">Mi perfil</h1>
        <p class="mt-1 text-sm text-text-muted">
          Datos institucionales en solo lectura y contacto editable.
        </p>
      </header>

      @if (!authStore.profile()) {
        <sc-skeleton [rows]="2"></sc-skeleton>
      } @else {
        <section class="rounded-card border border-border bg-surface p-6 shadow-sm">
          <h2 class="mb-4 text-base font-semibold text-ink">Datos personales</h2>
          <dl class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt class="text-xs font-medium text-text-muted">Nombre completo</dt>
              <dd class="mt-1 font-semibold text-ink">
                {{ authStore.profile()!.firstNames }}
                {{ authStore.profile()!.lastNames }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-text-muted">Documento</dt>
              <dd class="mt-1 font-mono text-ink">
                {{ authStore.profile()!.documentType }}
                {{ authStore.profile()!.documentNumber }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-text-muted">Rol</dt>
              <dd class="mt-1 text-ink">
                {{ authStore.isAdmin() ? 'Administrador' : 'Profesional de salud' }}
              </dd>
            </div>
            <div>
              <dt class="text-xs font-medium text-text-muted">Establecimiento</dt>
              <dd class="mt-1 text-ink">
                {{ authStore.profile()!.establishment?.name || 'No asignado' }}
              </dd>
            </div>
          </dl>
        </section>

        <section class="rounded-card border border-border bg-surface p-6 shadow-sm">
          <h2 class="mb-4 text-base font-semibold text-ink">Datos de contacto</h2>
          @if (errorMessage()) {
            <div
              role="alert"
              class="mb-4 rounded-control border border-critical/40 bg-critical-bg p-3 text-sm text-critical"
            >
              {{ errorMessage() }}
            </div>
          }
          <form (ngSubmit)="saveContact()" class="space-y-4">
            <div>
              <label for="profile-email" class="mb-1.5 block text-sm font-medium text-ink">
                Correo electrónico
              </label>
              <input
                id="profile-email"
                name="email"
                type="email"
                required
                [(ngModel)]="email"
                class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label for="profile-phone" class="mb-1.5 block text-sm font-medium text-ink">
                Teléfono celular
              </label>
              <input
                id="profile-phone"
                name="phone"
                type="tel"
                [(ngModel)]="phone"
                placeholder="+51 999999999"
                class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
              />
            </div>

            <div class="flex justify-end">
              <sc-button type="submit" icon="save" [loading]="saving()">
                {{ strings.common.save }}
              </sc-button>
            </div>
          </form>
        </section>
      }
    </div>
  `,
})
export class ProfilePageComponent implements OnInit {
  readonly authStore = inject(AuthStore);
  private readonly toast = inject(ScToastService);
  readonly strings = APP_STRINGS;

  email = '';
  phone = '';
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.authStore.restoreSession();
    const profile = this.authStore.profile();
    if (profile) {
      this.email = profile.email;
      this.phone = profile.phone ?? '';
    }
  }

  async saveContact(): Promise<void> {
    this.errorMessage.set(null);
    if (!this.email.trim()) {
      this.errorMessage.set('El correo electrónico es obligatorio.');
      return;
    }
    this.saving.set(true);
    try {
      await this.authStore.updateContact(this.email.trim(), this.phone.trim() || null);
      this.toast.show('Datos de contacto actualizados.', 'success');
    } catch (error) {
      this.errorMessage.set(parseApiError(error).message);
    } finally {
      this.saving.set(false);
    }
  }
}
