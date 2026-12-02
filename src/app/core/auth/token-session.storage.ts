import { Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { AuthTokens } from '../../features/auth/data/identity.repository';
import { JwtClaims, parseJwtClaims } from './jwt-claims';

const STORAGE_KEY = 'sc_web_tokens';

@Injectable({ providedIn: 'root' })
export class TokenSessionStorage {
  private readonly zone = inject(NgZone);
  private readonly tokensSignal = signal<AuthTokens | null>(
    this.readFromSession(),
  );
  private readonly warningSignal = signal<boolean>(false);
  private warningTimer: ReturnType<typeof setTimeout> | null = null;
  private clearSessionHooks: Array<() => void> = [];

  readonly tokens = this.tokensSignal.asReadonly();
  readonly showExpiryWarning = this.warningSignal.asReadonly();

  readonly claims = computed<JwtClaims | null>(() => {
    const t = this.tokensSignal();
    return t ? parseJwtClaims(t.accessToken) : null;
  });

  readonly isAuthenticated = computed(() => this.tokensSignal() !== null);

  constructor() {
    const existing = this.tokensSignal();
    if (existing) {
      this.scheduleWarning(existing);
    }
  }

  registerSessionClearHook(hook: () => void): void {
    this.clearSessionHooks.push(hook);
  }

  setTokens(tokens: AuthTokens): void {
    this.tokensSignal.set(tokens);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    } catch {
      void 0;
    }
    this.warningSignal.set(false);
    this.scheduleWarning(tokens);
  }

  dismissWarning(): void {
    this.warningSignal.set(false);
  }

  clear(): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }
    this.warningSignal.set(false);
    this.tokensSignal.set(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      void 0;
    }
    for (const hook of this.clearSessionHooks) {
      hook();
    }
  }

  private scheduleWarning(tokens: AuthTokens): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }
    const claims = parseJwtClaims(tokens.accessToken);
    const nowSec = Math.floor(Date.now() / 1000);
    const expiresInSec =
      claims?.exp && claims.exp > nowSec
        ? claims.exp - nowSec
        : tokens.expiresIn || 600;
    const triggerDelayMs = Math.max(5000, (expiresInSec - 120) * 1000);
    this.zone.runOutsideAngular(() => {
      this.warningTimer = setTimeout(() => {
        this.zone.run(() => {
          if (this.tokensSignal()) {
            this.warningSignal.set(true);
          }
        });
      }, triggerDelayMs);
    });
  }

  private readFromSession(): AuthTokens | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as AuthTokens;
      if (!parsed?.accessToken || !parsed?.refreshToken) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
