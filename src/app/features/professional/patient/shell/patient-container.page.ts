import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  ScButtonComponent,
  ScPatientHeaderComponent,
  ScToastService,
} from '../../../../shared/ui';
import { AssistantDrawerComponent } from '../assistant/assistant-drawer.component';
import { ProvenanceDrawerComponent } from '../summary/provenance-drawer.component';
import { PatientContextStore } from './patient-context.store';

@Component({
  selector: 'app-patient-container-page',
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ScButtonComponent,
    ScPatientHeaderComponent,
    ProvenanceDrawerComponent,
    AssistantDrawerComponent,
  ],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a
          routerLink="/professional/home"
          class="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <span class="material-symbols-rounded text-[18px]" aria-hidden="true"
            >arrow_back</span
          >
          <span>Volver al buscador</span>
        </a>

        <div class="flex flex-wrap items-center gap-2">
          <sc-button
            variant="secondary"
            icon="sync"
            [loading]="contextStore.loading()"
            (clicked)="refreshSummary()"
          >
            Actualizar resumen
          </sc-button>
          <sc-button
            variant="primary"
            icon="support_agent"
            (clicked)="openAssistant()"
          >
            Preguntar al asistente
          </sc-button>
        </div>
      </div>

      @if (contextStore.headerData()) {
        <sc-patient-header [header]="contextStore.headerData()!"></sc-patient-header>
      }

      <nav
        class="flex gap-1 overflow-x-auto border-b border-border"
        aria-label="Secciones del paciente"
      >
        <a
          routerLink="summary"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center px-4 text-sm text-text-muted hover:text-ink"
        >
          Resumen
        </a>
        <a
          routerLink="history"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center px-4 text-sm text-text-muted hover:text-ink"
        >
          Historial
        </a>
        <a
          routerLink="results"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center px-4 text-sm text-text-muted hover:text-ink"
        >
          Resultados
        </a>
        <a
          routerLink="documents"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center px-4 text-sm text-text-muted hover:text-ink"
        >
          Documentos
        </a>
        <a
          routerLink="alerts"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-4 text-sm text-text-muted hover:text-ink"
        >
          <span>Alertas</span>
          @if (contextStore.newAlertsCount() > 0) {
            <span
              class="sc-tabular rounded-full bg-critical px-2 py-0.5 text-xs font-bold text-white"
            >
              {{ contextStore.newAlertsCount() }}
            </span>
          }
        </a>
        <a
          routerLink="sources"
          routerLinkActive="border-b-2 border-primary text-primary font-semibold"
          class="inline-flex min-h-[44px] shrink-0 items-center px-4 text-sm text-text-muted hover:text-ink"
        >
          Fuentes
        </a>
      </nav>

      <router-outlet></router-outlet>
    </div>

    <app-provenance-drawer
      [patientId]="contextStore.patientId()"
      [recordId]="contextStore.provenanceRecordId()"
      (closed)="contextStore.closeProvenance()"
    ></app-provenance-drawer>

    <app-assistant-drawer
      [open]="contextStore.assistantOpen()"
      [patientId]="contextStore.patientId()"
      (closed)="contextStore.closeAssistant()"
      (sourceSelected)="contextStore.openProvenance($event)"
    ></app-assistant-drawer>
  `,
})
export class PatientContainerPageComponent implements OnInit, OnDestroy {
  readonly contextStore = inject(PatientContextStore);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ScToastService);
  private paramSub?: Subscription;

  ngOnInit(): void {
    this.paramSub = this.route.paramMap.subscribe((params) => {
      const id = params.get('patientId') ?? '';
      if (id) {
        void this.contextStore.load(id);
      }
    });
  }

  ngOnDestroy(): void {
    this.paramSub?.unsubscribe();
  }

  async refreshSummary(): Promise<void> {
    const id = this.contextStore.patientId();
    if (!id) {
      return;
    }
    await this.contextStore.load(id);
    this.toast.show('Resumen actualizado.', 'success');
  }

  openAssistant(): void {
    this.contextStore.openAssistant();
  }
}
