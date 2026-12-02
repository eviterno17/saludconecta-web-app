import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { APP_STRINGS } from '../../../core/l10n/app-strings';
import { ScDateTimePipe } from '../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScDataTableComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScTableColumn,
} from '../../../shared/ui';
import {
  AccessRequestItem,
  AccessRequestStatus,
} from './data/consent-professional.models';
import { CONSENT_PROFESSIONAL_REPOSITORY } from './data/consent-professional.repository';

@Component({
  selector: 'app-sent-requests-page',
  imports: [
    CommonModule,
    FormsModule,
    ScDateTimePipe,
    ScButtonComponent,
    ScDataTableComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-4">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-ink">Solicitudes enviadas</h1>
          <p class="mt-1 text-sm text-text-muted">
            Estado de autorizaciones solicitadas a sus pacientes.
          </p>
        </div>

        <div class="flex items-center gap-2">
          <label for="req-status-filter" class="text-xs font-semibold text-ink">
            Estado:
          </label>
          <select
            id="req-status-filter"
            [(ngModel)]="statusFilter"
            (ngModelChange)="load()"
            class="h-10 rounded-control border border-border bg-surface px-3 text-sm text-ink"
          >
            <option value="">Todas</option>
            <option value="PENDING">Pendientes</option>
            <option value="GRANTED">Autorizadas</option>
            <option value="DENIED">Denegadas</option>
          </select>
        </div>
      </header>

      @if (loading()) {
        <sc-skeleton [rows]="3"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state
          [message]="error()!"
          (retry)="load()"
        ></sc-error-state>
      } @else if (items().length === 0) {
        <sc-empty-state
          icon="assignment"
          title="Sin solicitudes"
          message="No hay solicitudes registradas con el filtro seleccionado."
        ></sc-empty-state>
      } @else {
        <sc-data-table [columns]="columns" [rows]="items()">
          <ng-template #scRow let-row>
            <td class="px-4 py-3 font-medium text-ink">
              {{ row.patient.fullName }}
            </td>
            <td class="px-4 py-3 text-text-muted">
              {{ row.createdAt | scDateTime }}
            </td>
            <td class="px-4 py-3 text-ink">
              {{ row.purpose === 'CONSULTATION' ? 'Consulta' : 'Referencia' }}
            </td>
            <td class="px-4 py-3 text-xs text-text-muted">
              {{ formatScope(row.scope) }}
            </td>
            <td class="px-4 py-3">
              <sc-status-chip [status]="row.status"></sc-status-chip>
            </td>
            <td class="px-4 py-3 text-right">
              @if (row.status === 'GRANTED') {
                <sc-button
                  variant="tertiary"
                  (clicked)="openSummary(row.patient.id)"
                >
                  Abrir resumen
                </sc-button>
              }
            </td>
          </ng-template>
        </sc-data-table>
      }
    </div>
  `,
})
export class SentRequestsPageComponent implements OnInit {
  private readonly repo = inject(CONSENT_PROFESSIONAL_REPOSITORY);
  private readonly router = inject(Router);
  readonly strings = APP_STRINGS;

  statusFilter: AccessRequestStatus | '' = '';
  readonly items = signal<AccessRequestItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly columns: ScTableColumn<AccessRequestItem>[] = [
    { key: 'patient', header: 'Paciente' },
    {
      key: 'createdAt',
      header: 'Fecha',
      sortable: true,
      sortValue: (r) => r.createdAt,
    },
    { key: 'purpose', header: 'Finalidad' },
    { key: 'scope', header: 'Alcance' },
    { key: 'status', header: 'Estado' },
    { key: 'actions', header: 'Acción', alignRight: true },
  ];

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const page = await firstValueFrom(
        this.repo.getSentAccessRequests(
          this.statusFilter || undefined,
          1,
          30,
        ),
      );
      this.items.set(page.items);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  formatScope(scope: string[]): string {
    return scope
      .map(
        (key) =>
          this.strings.categories[
            key as keyof typeof this.strings.categories
          ] ?? key,
      )
      .join(', ');
  }

  async openSummary(patientId: string): Promise<void> {
    await this.router.navigate([
      '/professional/patients',
      patientId,
      'summary',
    ]);
  }
}
