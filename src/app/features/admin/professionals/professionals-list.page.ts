import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { Establishment } from '../../../core/models/clinical.models';
import {
  ScButtonComponent,
  ScDataTableComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScTableColumn,
  ScToastService,
} from '../../../shared/ui';
import { AccountStatus, ProfessionalAccount } from '../data/admin.models';
import { ADMIN_REPOSITORY } from '../data/admin.repository';
import { RegisterProfessionalModalComponent } from './register-professional-modal.component';

@Component({
  selector: 'app-professionals-list-page',
  imports: [
    CommonModule,
    FormsModule,
    ScButtonComponent,
    ScDataTableComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
    RegisterProfessionalModalComponent,
  ],
  template: `
    <div class="space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-semibold text-ink">Personal de salud</h1>
          <p class="mt-1 text-sm text-text-muted">
            Administre cuentas de profesionales autorizados y su establecimiento asignado.
          </p>
        </div>
        <sc-button
          variant="primary"
          icon="person_add"
          (clicked)="modalOpen.set(true)"
        >
          Registrar profesional
        </sc-button>
      </header>

      <section class="rounded-card border border-border bg-surface p-4 shadow-sm">
        <div class="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div>
            <label for="prof-doc" class="mb-1 block text-xs font-medium text-text-muted">
              Documento o nombre
            </label>
            <input
              id="prof-doc"
              type="text"
              [(ngModel)]="documentFilter"
              placeholder="Ej. 40000001"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>
          <div>
            <label for="prof-est" class="mb-1 block text-xs font-medium text-text-muted">
              Establecimiento
            </label>
            <select
              id="prof-est"
              [(ngModel)]="establishmentFilter"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Todos</option>
              @for (est of establishments(); track est.establishmentId) {
                <option [value]="est.establishmentId">{{ est.name }}</option>
              }
            </select>
          </div>
          <div>
            <label for="prof-role" class="mb-1 block text-xs font-medium text-text-muted">
              Profesión
            </label>
            <select
              id="prof-role"
              [(ngModel)]="professionFilter"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Todas</option>
              <option value="PHYSICIAN">Médico</option>
              <option value="NURSE">Enfermero(a)</option>
              <option value="OBSTETRICIAN">Obstetra</option>
              <option value="DENTIST">Odontólogo(a)</option>
              <option value="PSYCHOLOGIST">Psicólogo(a)</option>
              <option value="NUTRITIONIST">Nutricionista</option>
            </select>
          </div>
          <div>
            <label for="prof-status" class="mb-1 block text-xs font-medium text-text-muted">
              Estado
            </label>
            <select
              id="prof-status"
              [(ngModel)]="statusFilter"
              class="h-[40px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Todos</option>
              <option value="ACTIVE">Activos</option>
              <option value="LOCKED">Bloqueados</option>
              <option value="INACTIVE">Inactivos</option>
            </select>
          </div>
          <div class="flex items-end gap-2">
            <sc-button variant="primary" icon="search" (clicked)="loadProfessionals()">
              Buscar
            </sc-button>
            <sc-button variant="tertiary" (clicked)="clearFilters()">
              Limpiar
            </sc-button>
          </div>
        </div>
      </section>

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="loadProfessionals()"></sc-error-state>
      } @else if (items().length === 0) {
        <sc-empty-state
          icon="badge"
          title="Sin profesionales registrados"
          message="No hay cuentas que coincidan con los filtros seleccionados."
        ></sc-empty-state>
      } @else {
        <sc-data-table [columns]="columns" [rows]="items()">
          <ng-template #scRow let-row>
            <td class="px-4 py-3">
              <div class="font-medium text-ink">{{ row.fullName }}</div>
              <div class="text-xs text-text-muted">{{ row.email }}</div>
            </td>
            <td class="px-4 py-3 font-mono text-sm text-ink">
              {{ row.documentNumber }}
            </td>
            <td class="px-4 py-3 text-sm text-ink">
              {{ professionLabel(row.profession) }}
            </td>
            <td class="px-4 py-3 text-sm text-text-muted">
              {{ row.establishment.name }}
            </td>
            <td class="px-4 py-3">
              <sc-status-chip
                [status]="row.status === 'ACTIVE' ? 'ACCOUNT_ACTIVE' : row.status"
              ></sc-status-chip>
            </td>
            <td class="px-4 py-3 text-right">
              <sc-button variant="tertiary" (clicked)="openDetail(row.accountId)">
                Ver detalle
              </sc-button>
            </td>
          </ng-template>
        </sc-data-table>
      }
    </div>

    <app-register-professional-modal
      [open]="modalOpen()"
      [establishments]="establishments()"
      (closed)="modalOpen.set(false)"
      (created)="onCreated()"
    ></app-register-professional-modal>
  `,
})
export class ProfessionalsListPageComponent implements OnInit {
  private readonly repo = inject(ADMIN_REPOSITORY);
  private readonly router = inject(Router);
  private readonly toast = inject(ScToastService);

  documentFilter = '';
  establishmentFilter = '';
  professionFilter = '';
  statusFilter: AccountStatus | '' = '';

  readonly establishments = signal<Establishment[]>([]);
  readonly items = signal<ProfessionalAccount[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly modalOpen = signal(false);

  readonly columns: ScTableColumn<ProfessionalAccount>[] = [
    { key: 'fullName', header: 'Profesional' },
    { key: 'documentNumber', header: 'Documento' },
    { key: 'profession', header: 'Profesión' },
    { key: 'establishment', header: 'Establecimiento' },
    { key: 'status', header: 'Estado' },
    { key: 'actions', header: 'Acción', alignRight: true },
  ];

  ngOnInit(): void {
    void this.loadEstablishments();
    void this.loadProfessionals();
  }

  async loadEstablishments(): Promise<void> {
    try {
      const list = await firstValueFrom(this.repo.getEstablishments());
      this.establishments.set(list);
    } catch {
      this.establishments.set([]);
    }
  }

  async loadProfessionals(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.getProfessionals({
          document: this.documentFilter.trim() || undefined,
          establishmentId: this.establishmentFilter || undefined,
          profession: this.professionFilter || undefined,
          status: this.statusFilter || undefined,
          page: 1,
          size: 30,
        }),
      );
      this.items.set(res.items);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  clearFilters(): void {
    this.documentFilter = '';
    this.establishmentFilter = '';
    this.professionFilter = '';
    this.statusFilter = '';
    void this.loadProfessionals();
  }

  openDetail(accountId: string): void {
    void this.router.navigate(['/admin/professionals', accountId]);
  }

  onCreated(): void {
    this.modalOpen.set(false);
    this.toast.show('Cuenta profesional creada correctamente.', 'success');
    void this.loadProfessionals();
  }

  professionLabel(profession: string): string {
    switch (profession) {
      case 'PHYSICIAN':
        return 'Médico';
      case 'NURSE':
        return 'Enfermero(a)';
      case 'OBSTETRICIAN':
        return 'Obstetra';
      case 'DENTIST':
        return 'Odontólogo(a)';
      case 'PSYCHOLOGIST':
        return 'Psicólogo(a)';
      case 'NUTRITIONIST':
        return 'Nutricionista';
      default:
        return 'Otro';
    }
  }
}
