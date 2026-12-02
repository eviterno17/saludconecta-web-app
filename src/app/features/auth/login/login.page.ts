import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthStore } from '../../../core/auth/auth.store';
import { parseApiError } from '../../../core/http/api-error';
import { APP_STRINGS } from '../../../core/l10n/app-strings';
import { ScButtonComponent } from '../../../shared/ui';

@Component({
  selector: 'app-login-page',
  imports: [CommonModule, FormsModule, ScButtonComponent],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div class="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-md sm:p-8">
        <div class="mb-6 flex items-center gap-3">
          <div
            class="flex h-11 w-11 items-center justify-center rounded-card bg-primary-light text-primary"
          >
            <span class="material-symbols-rounded text-[26px]" aria-hidden="true"
              >local_hospital</span
            >
          </div>
          <div>
            <h1 class="text-xl font-semibold text-ink">
              {{ strings.auth.loginTitle }}
            </h1>
            <p class="text-xs text-text-muted">
              {{ strings.auth.loginSubtitle }}
            </p>
          </div>
        </div>

        @if (errorMessage()) {
          <div
            role="alert"
            class="mb-4 flex items-start gap-2.5 rounded-control border p-3 text-sm"
            [ngClass]="
              isLocked()
                ? 'border-warning/40 bg-warning-bg text-warning'
                : 'border-critical/40 bg-critical-bg text-critical'
            "
          >
            <span class="material-symbols-rounded mt-0.5 text-[18px]" aria-hidden="true">
              {{ isLocked() ? 'lock_clock' : 'error' }}
            </span>
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form (ngSubmit)="submit()" class="flex flex-col gap-4">
          <div>
            <label
              for="login-email"
              class="mb-1.5 block text-sm font-medium text-ink"
            >
              {{ strings.auth.emailLabel }}
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              [(ngModel)]="email"
              [disabled]="authStore.loading()"
              autocomplete="username"
              placeholder="nombre@demo.saludconecta.pe"
              class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-background"
            />
          </div>

          <div>
            <label
              for="login-password"
              class="mb-1.5 block text-sm font-medium text-ink"
            >
              {{ strings.auth.passwordLabel }}
            </label>
            <div class="relative">
              <input
                id="login-password"
                name="password"
                [type]="showPassword() ? 'text' : 'password'"
                required
                [(ngModel)]="password"
                [disabled]="authStore.loading()"
                autocomplete="current-password"
                class="h-10 w-full rounded-control border border-border bg-surface px-3 pr-10 text-sm text-ink focus:border-primary focus:outline-none disabled:bg-background"
              />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-ink"
              >
                <span class="material-symbols-rounded text-[18px]" aria-hidden="true">
                  {{ showPassword() ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <div class="pt-2">
            <sc-button
              type="submit"
              icon="login"
              [fullWidth]="true"
              [loading]="authStore.loading()"
            >
              {{ strings.auth.signInButton }}
            </sc-button>
          </div>

          @if (authStore.loading()) {
            <p class="text-center text-xs text-text-muted" aria-live="polite">
              {{ strings.auth.coldStartNotice }}
            </p>
          }
        </form>
      </div>
    </div>
  `,
})
export class LoginPageComponent {
  readonly authStore = inject(AuthStore);
  readonly strings = APP_STRINGS;

  email = '';
  password = '';
  readonly showPassword = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly isLocked = signal(false);

  async submit(): Promise<void> {
    this.errorMessage.set(null);
    this.isLocked.set(false);
    if (!this.email.trim() || !this.password) {
      this.errorMessage.set('Ingrese su correo y contraseña.');
      return;
    }
    try {
      await this.authStore.signIn(this.email, this.password);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === this.strings.auth.patientBlockedNotice
      ) {
        this.errorMessage.set(error.message);
        return;
      }
      const parsed = parseApiError(error);
      this.isLocked.set(parsed.status === 423);
      this.errorMessage.set(parsed.message);
    }
  }
}
