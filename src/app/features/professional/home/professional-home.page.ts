import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription, firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../core/http/api-error';
import { DocumentType } from '../../../core/models/clinical.models';
import { ScDateTimePipe } from '../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
  ScToastService,
} from '../../../shared/ui';
import {
  AccessRequestItem,
  EmergencyAccessItem,
  PatientSearchResult,
} from '../access-requests/data/consent-professional.models';
import { CONSENT_PROFESSIONAL_REPOSITORY } from '../access-requests/data/consent-professional.repository';
import { EmergencyAccessModalComponent } from '../access-requests/emergency-access-modal.component';
import { RequestAccessModalComponent } from '../access-requests/request-access-modal.component';
import { PatientContextStore } from '../patient/shell/patient-context.store';
import {
  RecentPatientEntry,
  RecentPatientsStore,
} from './recent-patients.store';

@Component({
  selector: 'app-professional-home-page',
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    ScDateTimePipe,
    ScButtonComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
    RequestAccessModalComponent,
    EmergencyAccessModalComponent,
  ],
  template: `
    <div class="space-y-6">
      <header>
        <h1 class="text-2xl font-semibold text-ink">Búsqueda clínica de pacientes</h1>
        <p class="mt-1 text-sm text-text-muted">
          Localice al paciente por tipo y número de documento para revisar su estado de autorización.
        </p>
      </header>

      @if (activeEmergency()) {
        <div
          role="alert"
          class="flex flex-wrap items-center justify-between gap-3 rounded-card border border-critical bg-critical-bg px-4 py-3 text-sm"
        >
          <div class="flex items-center gap-2.5 text-critical">
            <span class="material-symbols-rounded text-[22px]" aria-hidden="true"
              >emergency</span
            >
            <div>
              <p class="font-semibold">
                Acceso de emergencia activo hasta {{ activeEmergency()!.endsAt | scDateTime }}
              </p>
              <p class="text-xs text-ink">
                Todo acceso realizado en este modo queda auditado y será revisado.
              </p>
            </div>
          </div>
          <sc-button
            variant="destructive"
            (clicked)="openPatientSummary(activeEmergency()!.patient.id)"
          >
            Abrir resumen
          </sc-button>
        </div>
      }

      <section class="rounded-card border border-border bg-surface p-5 shadow-sm">
        <form (ngSubmit)="search()" class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div class="w-full sm:w-44">
            <label for="search-doc-type" class="mb-1 block text-xs font-semibold text-ink">
              Tipo de documento
            </label>
            <select
              id="search-doc-type"
              name="documentType"
              [(ngModel)]="documentType"
              class="h-10 w-full rounded-control border border-border bg-surface px-3 text-sm text-ink"
            >
              <option value="DNI">DNI</option>
              <option value="CE">Carnet de Extranjería</option>
              <option value="PASSPORT">Pasaporte</option>
            </select>
          </div>

          <div class="flex-1">
            <label for="search-doc-number" class="mb-1 block text-xs font-semibold text-ink">
              Número de documento
            </label>
            <input
              id="search-doc-number"
              name="documentNumber"
              type="text"
              [(ngModel)]="documentNumber"
              placeholder="Ejemplo: 70000001"
              class="h-10 w-full rounded-control border border-border bg-surface px-3 font-mono text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <sc-button
            type="submit"
            icon="search"
            [loading]="searching()"
          >
            Buscar paciente
          </sc-button>
        </form>

        @if (searchError()) {
          <div class="mt-4">
            <sc-error-state
              [message]="searchError()!"
              (retry)="search()"
            ></sc-error-state>
          </div>
        } @else if (searching()) {
          <div class="mt-4">
            <sc-skeleton [rows]="1"></sc-skeleton>
          </div>
        } @else {
          @if (searchResult(); as res) {
            <div class="mt-5">
            @if (!res.found) {
              <sc-empty-state
                icon="person_search"
                title="Paciente no encontrado"
                message="Verifique el tipo y número de documento ingresados."
              ></sc-empty-state>
            } @else {
              <div class="rounded-card border border-primary/30 bg-primary-light/40 p-4">
                <div class="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <h2 class="text-lg font-semibold text-ink">
                        {{ res.fullName }}
                      </h2>
                      <span class="font-mono text-xs text-text-muted">
                        {{ res.maskedDocument }}
                      </span>
                      @if (res.age !== null && res.age !== undefined) {
                        <span class="text-sm text-text-muted">
                          · {{ res.age }} años
                        </span>
                      }
                    </div>
                    <div class="mt-2 flex flex-wrap items-center gap-2">
                      @if (res.authorization) {
                        <sc-status-chip [status]="res.authorization"></sc-status-chip>
                      }
                      @if (res.authorizationValidUntil) {
                        <span class="text-xs text-text-muted">
                          Vigente hasta {{ res.authorizationValidUntil | scDateTime }}
                        </span>
                      }
                    </div>
                    @if (!res.hasAccount) {
                      <p class="mt-2 rounded-control bg-warning-bg px-3 py-2 text-xs text-warning">
                        Este paciente no tiene cuenta activa en SaludConecta para responder solicitudes de acceso. Solo puede consultarse mediante acceso de emergencia si corresponde.
                      </p>
                    }
                  </div>

                  <div class="flex flex-wrap gap-2">
                    @if (res.authorization === 'AUTHORIZED') {
                      <sc-button
                        icon="folder_open"
                        (clicked)="openResultSummary(res)"
                      >
                        Abrir resumen
                      </sc-button>
                    } @else if (res.authorization === 'EMERGENCY_ACTIVE') {
                      <sc-button
                        variant="destructive"
                        icon="emergency"
                        (clicked)="openResultSummary(res)"
                      >
                        Abrir resumen
                      </sc-button>
                    } @else if (res.authorization === 'PENDING') {
                      <sc-button
                        variant="secondary"
                        [disabled]="true"
                        disabledReason="Ya existe una solicitud pendiente de respuesta del paciente"
                      >
                        Solicitud pendiente
                      </sc-button>
                    } @else {
                      @if (res.hasAccount) {
                        <sc-button
                          variant="primary"
                          icon="lock_open"
                          (clicked)="requestModalOpen.set(true)"
                        >
                          Solicitar acceso
                        </sc-button>
                      }
                      <sc-button
                        variant="destructive"
                        icon="emergency"
                        (clicked)="emergencyModalOpen.set(true)"
                      >
                        Acceso de emergencia
                      </sc-button>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
          }
        }
      </section>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section class="rounded-card border border-border bg-surface p-5 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-base font-semibold text-ink">
              Pacientes consultados recientemente
            </h2>
            <span class="text-xs text-text-muted">Sesión actual</span>
          </div>

          @if (recentStore.items().length === 0) {
            <p class="text-sm text-text-muted">
              Aún no ha abierto resúmenes clínicos en esta sesión.
            </p>
          } @else {
            <div class="divide-y divide-border/60">
              @for (item of recentStore.items(); track item.patientId) {
                <div class="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p class="text-sm font-semibold text-ink">{{ item.fullName }}</p>
                    <p class="font-mono text-xs text-text-muted">
                      {{ item.maskedDocument }}
                    </p>
                  </div>
                  <sc-button
                    variant="tertiary"
                    (clicked)="openRecent(item)"
                  >
                    Abrir resumen
                  </sc-button>
                </div>
              }
            </div>
          }
        </section>

        <section class="rounded-card border border-border bg-surface p-5 shadow-sm">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-base font-semibold text-ink">Solicitudes enviadas</h2>
            <a
              routerLink="/professional/requests"
              class="text-xs font-semibold text-primary hover:underline"
            >
              Ver todas
            </a>
          </div>

          @if (loadingRequests()) {
            <sc-skeleton [rows]="2"></sc-skeleton>
          } @else if (recentRequests().length === 0) {
            <p class="text-sm text-text-muted">
              No tiene solicitudes recientes registradas.
            </p>
          } @else {
            <div class="divide-y divide-border/60">
              @for (req of recentRequests(); track req.requestId) {
                <div class="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p class="text-sm font-medium text-ink">{{ req.patient.fullName }}</p>
                    <p class="text-xs text-text-muted">
                      {{ req.createdAt | scDateTime }}
                    </p>
                  </div>
                  <sc-status-chip [status]="req.status"></sc-status-chip>
                </div>
              }
            </div>
          }
        </section>
      </div>
    </div>

    <app-request-access-modal
      [open]="requestModalOpen()"
      [patient]="searchResult()"
      (submitted)="onRequestSubmitted($event)"
      (cancelled)="requestModalOpen.set(false)"
    ></app-request-access-modal>

    <app-emergency-access-modal
      [open]="emergencyModalOpen()"
      [patient]="searchResult()"
      (activated)="onEmergencyActivated($event)"
      (cancelled)="emergencyModalOpen.set(false)"
    ></app-emergency-access-modal>
  `,
})
export class ProfessionalHomePageComponent implements OnInit, OnDestroy {
  private readonly repo = inject(CONSENT_PROFESSIONAL_REPOSITORY);
  private readonly patientContext = inject(PatientContextStore);
  readonly recentStore = inject(RecentPatientsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ScToastService);
  private querySub?: Subscription;

  documentType: DocumentType = 'DNI';
  documentNumber = '';
  readonly searching = signal(false);
  readonly searchError = signal<string | null>(null);
  readonly searchResult = signal<PatientSearchResult | null>(null);
  readonly recentRequests = signal<AccessRequestItem[]>([]);
  readonly loadingRequests = signal(false);
  readonly requestModalOpen = signal(false);
  readonly emergencyModalOpen = signal(false);
  readonly activeEmergency = signal<EmergencyAccessItem | null>(null);

  ngOnInit(): void {
    void this.loadRecentRequests();
    this.querySub = this.route.queryParamMap.subscribe((params) => {
      const doc = params.get('doc');
      if (doc) {
        this.documentNumber = doc;
        void this.search();
      }
    });
  }

  ngOnDestroy(): void {
    this.querySub?.unsubscribe();
  }

  async search(): Promise<void> {
    if (!this.documentNumber.trim()) {
      return;
    }
    this.searching.set(true);
    this.searchError.set(null);
    try {
      const res = await firstValueFrom(
        this.repo.searchPatient(this.documentType, this.documentNumber),
      );
      this.searchResult.set(res);
    } catch (error) {
      this.searchError.set(parseApiError(error).message);
    } finally {
      this.searching.set(false);
    }
  }

  async loadRecentRequests(): Promise<void> {
    this.loadingRequests.set(true);
    try {
      const page = await firstValueFrom(
        this.repo.getSentAccessRequests(undefined, 1, 5),
      );
      this.recentRequests.set(page.items);
    } catch {
      void 0;
    } finally {
      this.loadingRequests.set(false);
    }
  }

  async openResultSummary(res: PatientSearchResult): Promise<void> {
    if (!res.patientId) {
      return;
    }
    this.recentStore.recordFromSearch(res);
    this.patientContext.registerIdentity(res.patientId, {
      fullName: res.fullName ?? 'Paciente',
      maskedDocument: res.maskedDocument ?? '****',
      age: res.age,
    });
    await this.openPatientSummary(res.patientId);
  }

  async openRecent(item: RecentPatientEntry): Promise<void> {
    this.patientContext.registerIdentity(item.patientId, {
      fullName: item.fullName,
      maskedDocument: item.maskedDocument,
      age: item.age,
    });
    await this.openPatientSummary(item.patientId);
  }

  async openPatientSummary(patientId: string): Promise<void> {
    await this.router.navigate([
      '/professional/patients',
      patientId,
      'summary',
    ]);
  }

  onRequestSubmitted(created: AccessRequestItem): void {
    this.requestModalOpen.set(false);
    this.recentRequests.update((list) => [created, ...list].slice(0, 5));
    this.searchResult.update((res) =>
      res ? { ...res, authorization: 'PENDING' } : res,
    );
    this.toast.show('Solicitud de acceso enviada al paciente.', 'success');
  }

  onEmergencyActivated(emergency: EmergencyAccessItem): void {
    this.emergencyModalOpen.set(false);
    this.activeEmergency.set(emergency);
    this.searchResult.update((res) =>
      res
        ? {
            ...res,
            authorization: 'EMERGENCY_ACTIVE',
            authorizationValidUntil: emergency.endsAt,
          }
        : res,
    );
    this.toast.show('Acceso de emergencia activado.', 'warning');
  }
}
