import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { ScDateTimePipe } from '../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScConfirmDialogComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScToastService,
} from '../../../shared/ui';
import { ProfessionalAccount } from '../data/admin.models';
import { ADMIN_REPOSITORY } from '../data/admin.repository';

@Component({
  selector: 'app-professional-detail-page',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ScDateTimePipe,
    ScButtonComponent,
    ScConfirmDialogComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-6">
      <a
        routerLink="/admin/professionals"
        class="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <span class="material-symbols-rounded text-[18px]" aria-hidden="true">arrow_back</span>
        <span>Volver al listado de personal</span>
      </a>

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="load()"></sc-error-state>
      } @else {
        @if (account(); as prof) {
          <section class="rounded-card border border-border bg-surface p-6 shadow-sm">
            <div class="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-4">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h1 class="text-2xl font-semibold text-ink">{{ prof.fullName }}</h1>
                  <sc-status-chip
                    [status]="prof.status === 'ACTIVE' ? 'ACCOUNT_ACTIVE' : prof.status"
                  ></sc-status-chip>
                </div>
                <p class="mt-1 text-sm text-text-muted">{{ prof.email }}</p>
              </div>

              @if (prof.status !== 'INACTIVE') {
                <sc-button
                  variant="destructive"
                  icon="person_off"
                  (clicked)="confirmOpen.set(true)"
                >
                  Desactivar profesional
                </sc-button>
              }
            </div>

            <dl class="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt class="text-xs font-medium text-text-muted">Documento</dt>
                <dd class="mt-0.5 font-mono text-ink">{{ prof.documentNumber }}</dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-text-muted">Profesión</dt>
                <dd class="mt-0.5 text-ink">{{ prof.profession }}</dd>
              </div>
              <div>
                <dt class="text-xs font-medium text-text-muted">Establecimiento</dt>
                <dd class="mt-0.5 text-ink">{{ prof.establishment.name }}</dd>
              </div>
              @if (prof.createdAt) {
                <div>
                  <dt class="text-xs font-medium text-text-muted">Fecha de alta</dt>
                  <dd class="mt-0.5 text-ink">{{ prof.createdAt | scDateTime }}</dd>
                </div>
              }
            </dl>
          </section>
        }
      }
    </div>

    <sc-confirm-dialog
      [open]="confirmOpen()"
      title="Desactivar cuenta profesional"
      description="Al desactivar la cuenta se revocarán de inmediato las sesiones activas y el acceso al portal clínico."
      confirmLabel="Confirmar desactivación"
      [destructive]="true"
      [loading]="deactivating()"
      [confirmDisabled]="deactivationReason.trim().length < 5"
      (cancelled)="confirmOpen.set(false)"
      (confirmed)="confirmDeactivation()"
    >
      <div class="space-y-2">
        <label for="deact-reason" class="block text-xs font-medium text-ink">
          Motivo de desactivación (mínimo 5 caracteres)
        </label>
        <textarea
          id="deact-reason"
          rows="3"
          [(ngModel)]="deactivationReason"
          placeholder="Ej. Cese laboral o traslado fuera de la red."
          class="w-full rounded-control border border-border bg-surface p-2.5 text-sm text-ink focus:border-primary focus:outline-none"
        ></textarea>
      </div>
    </sc-confirm-dialog>
  `,
})
export class ProfessionalDetailPageComponent implements OnInit {
  private readonly repo = inject(ADMIN_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ScToastService);

  readonly account = signal<ProfessionalAccount | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly confirmOpen = signal(false);
  readonly deactivating = signal(false);
  deactivationReason = '';

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    const accountId = this.route.snapshot.paramMap.get('accountId') ?? '';
    if (!accountId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const prof = await firstValueFrom(this.repo.getProfessional(accountId));
      this.account.set(prof);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async confirmDeactivation(): Promise<void> {
    const prof = this.account();
    const reason = this.deactivationReason.trim();
    if (!prof || reason.length < 5) {
      return;
    }
    this.deactivating.set(true);
    try {
      const updated = await firstValueFrom(
        this.repo.deactivateProfessional(prof.accountId, reason),
      );
      this.account.set(updated);
      this.confirmOpen.set(false);
      this.deactivationReason = '';
      this.toast.show('Profesional desactivado y sesiones revocadas.', 'success');
    } catch (err) {
      this.toast.show(parseApiError(err).message, 'critical');
    } finally {
      this.deactivating.set(false);
    }
  }
}
