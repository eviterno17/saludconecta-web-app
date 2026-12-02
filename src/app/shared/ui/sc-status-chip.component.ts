import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { APP_STRINGS } from '../../core/l10n/app-strings';

export type ScChipTone = 'success' | 'warning' | 'critical' | 'info' | 'inactive';

export interface ScStatusChipView {
  label: string;
  icon: string;
  tone: ScChipTone;
}

const STATUS_MAP: Record<string, ScStatusChipView> = {
  PENDING: {
    label: APP_STRINGS.statuses.request.PENDING,
    icon: 'schedule',
    tone: 'warning',
  },
  GRANTED: {
    label: APP_STRINGS.statuses.request.GRANTED,
    icon: 'task_alt',
    tone: 'success',
  },
  DENIED: {
    label: APP_STRINGS.statuses.request.DENIED,
    icon: 'block',
    tone: 'critical',
  },
  ACTIVE: {
    label: APP_STRINGS.statuses.consent.ACTIVE,
    icon: 'verified_user',
    tone: 'success',
  },
  EXPIRING_SOON: {
    label: APP_STRINGS.statuses.consent.EXPIRING_SOON,
    icon: 'schedule',
    tone: 'warning',
  },
  EXPIRED: {
    label: APP_STRINGS.statuses.consent.EXPIRED,
    icon: 'history',
    tone: 'inactive',
  },
  REVOKED: {
    label: APP_STRINGS.statuses.consent.REVOKED,
    icon: 'block',
    tone: 'inactive',
  },
  AUTHORIZED: {
    label: APP_STRINGS.statuses.authorization.AUTHORIZED,
    icon: 'verified_user',
    tone: 'success',
  },
  NONE: {
    label: APP_STRINGS.statuses.authorization.NONE,
    icon: 'lock',
    tone: 'inactive',
  },
  EMERGENCY_ACTIVE: {
    label: APP_STRINGS.statuses.authorization.EMERGENCY_ACTIVE,
    icon: 'emergency',
    tone: 'critical',
  },
  HIGH: {
    label: APP_STRINGS.statuses.alertPriority.HIGH,
    icon: 'warning',
    tone: 'critical',
  },
  MEDIUM: {
    label: APP_STRINGS.statuses.alertPriority.MEDIUM,
    icon: 'warning',
    tone: 'warning',
  },
  LOW: {
    label: APP_STRINGS.statuses.alertPriority.LOW,
    icon: 'warning',
    tone: 'info',
  },
  NEW: {
    label: APP_STRINGS.statuses.alertStatus.NEW,
    icon: 'fiber_new',
    tone: 'info',
  },
  REVIEWED: {
    label: APP_STRINGS.statuses.alertStatus.REVIEWED,
    icon: 'task_alt',
    tone: 'inactive',
  },
  VALIDATED: {
    label: APP_STRINGS.statuses.validation.VALIDATED,
    icon: 'task_alt',
    tone: 'success',
  },
  NOT_VALIDATED: {
    label: APP_STRINGS.statuses.validation.NOT_VALIDATED,
    icon: 'help',
    tone: 'warning',
  },
  UNKNOWN: {
    label: APP_STRINGS.statuses.validation.UNKNOWN,
    icon: 'help',
    tone: 'inactive',
  },
  NOT_AVAILABLE: {
    label: APP_STRINGS.statuses.information.NOT_AVAILABLE,
    icon: 'cloud_off',
    tone: 'inactive',
  },
  NOT_AUTHORIZED: {
    label: APP_STRINGS.statuses.information.NOT_AUTHORIZED,
    icon: 'lock',
    tone: 'inactive',
  },
  RESPONDED: {
    label: APP_STRINGS.statuses.source.RESPONDED,
    icon: 'database',
    tone: 'success',
  },
  UNAVAILABLE: {
    label: APP_STRINGS.statuses.source.UNAVAILABLE,
    icon: 'sync_problem',
    tone: 'warning',
  },
  ERROR: {
    label: APP_STRINGS.statuses.source.ERROR,
    icon: 'sync_problem',
    tone: 'warning',
  },
  UPDATING: {
    label: APP_STRINGS.statuses.source.UPDATING,
    icon: 'sync',
    tone: 'info',
  },
  WITH_COUNTER: {
    label: APP_STRINGS.statuses.reference.WITH_COUNTER,
    icon: 'swap_horiz',
    tone: 'info',
  },
  WITHOUT_COUNTER: {
    label: APP_STRINGS.statuses.reference.WITHOUT_COUNTER,
    icon: 'swap_horiz',
    tone: 'inactive',
  },
  MATCH_ANCHORED: {
    label: APP_STRINGS.statuses.integrity.MATCH_ANCHORED,
    icon: 'fingerprint',
    tone: 'success',
  },
  MATCH_PENDING_ANCHOR: {
    label: APP_STRINGS.statuses.integrity.MATCH_PENDING_ANCHOR,
    icon: 'fingerprint',
    tone: 'info',
  },
  MISMATCH: {
    label: APP_STRINGS.statuses.integrity.MISMATCH,
    icon: 'fingerprint',
    tone: 'critical',
  },
  UNVERIFIABLE: {
    label: APP_STRINGS.statuses.integrity.UNVERIFIABLE,
    icon: 'fingerprint',
    tone: 'inactive',
  },
  EMERGENCY: {
    label: APP_STRINGS.statuses.emergency.EMERGENCY,
    icon: 'emergency',
    tone: 'critical',
  },
  INACTIVE: {
    label: APP_STRINGS.statuses.account.INACTIVE,
    icon: 'person',
    tone: 'inactive',
  },
  LOCKED: {
    label: APP_STRINGS.statuses.account.LOCKED,
    icon: 'person',
    tone: 'warning',
  },
  ACCOUNT_ACTIVE: {
    label: APP_STRINGS.statuses.account.ACTIVE,
    icon: 'person',
    tone: 'success',
  },
  JUSTIFIED: {
    label: 'Justificado',
    icon: 'task_alt',
    tone: 'success',
  },
  NOT_JUSTIFIED: {
    label: 'No justificado',
    icon: 'block',
    tone: 'critical',
  },
  COMPLETED: {
    label: 'Completada',
    icon: 'task_alt',
    tone: 'success',
  },
  RUNNING: {
    label: 'En progreso',
    icon: 'sync',
    tone: 'info',
  },
  FAILED: {
    label: 'Con fallos',
    icon: 'warning',
    tone: 'critical',
  },
};

@Component({
  selector: 'sc-status-chip',
  imports: [CommonModule],
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      [ngClass]="toneClass"
    >
      <span class="material-symbols-rounded text-[15px]" aria-hidden="true">{{
        resolved.icon
      }}</span>
      <span>{{ customLabel || resolved.label }}</span>
    </span>
  `,
})
export class ScStatusChipComponent {
  @Input() status = '';
  @Input() customLabel = '';
  @Input() tone?: ScChipTone;
  @Input() icon?: string;

  get resolved(): ScStatusChipView {
    const mapped = STATUS_MAP[this.status];
    if (mapped) {
      return {
        label: this.customLabel || mapped.label,
        icon: this.icon || mapped.icon,
        tone: this.tone || mapped.tone,
      };
    }
    return {
      label: this.customLabel || this.status,
      icon: this.icon || 'info',
      tone: this.tone || 'inactive',
    };
  }

  get toneClass(): string {
    return {
      success: 'bg-success-bg text-success',
      warning: 'bg-warning-bg text-warning',
      critical: 'bg-critical-bg text-critical',
      info: 'bg-info-bg text-info',
      inactive: 'bg-inactive-bg text-inactive',
    }[this.resolved.tone];
  }
}
