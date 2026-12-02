import { Component, inject, signal } from '@angular/core';
import { ScConfirmDialogComponent } from '../../shared/ui';
import { AuthStore } from '../auth/auth.store';
import { APP_STRINGS } from '../l10n/app-strings';

@Component({
  selector: 'sc-session-warning-modal',
  imports: [ScConfirmDialogComponent],
  template: `
    <sc-confirm-dialog
      [open]="authStore.showExpiryWarning()"
      [title]="strings.auth.sessionWarningTitle"
      [description]="strings.auth.sessionWarningBody"
      [confirmLabel]="strings.auth.keepConnected"
      [cancelLabel]="strings.auth.signOutButton"
      [loading]="refreshing()"
      (confirmed)="keepConnected()"
      (cancelled)="signOut()"
    ></sc-confirm-dialog>
  `,
})
export class SessionWarningModalComponent {
  readonly authStore = inject(AuthStore);
  readonly strings = APP_STRINGS;
  readonly refreshing = signal(false);

  async keepConnected(): Promise<void> {
    this.refreshing.set(true);
    try {
      await this.authStore.refreshSession();
    } finally {
      this.refreshing.set(false);
    }
  }

  async signOut(): Promise<void> {
    await this.authStore.signOut(true);
  }
}
