import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { parseApiError } from '../../../../core/http/api-error';
import { APP_STRINGS } from '../../../../core/l10n/app-strings';
import { InformationStatus } from '../../../../core/models/clinical.models';
import { ScDateTimePipe } from '../../../../shared/pipes/sc-date-time.pipe';
import {
  ScButtonComponent,
  ScDocumentViewerComponent,
  ScEmptyStateComponent,
  ScErrorStateComponent,
  ScSkeletonComponent,
  ScStatusChipComponent,
} from '../../../../shared/ui';
import {
  ClinicalDocument,
  ClinicalDocumentType,
  ReferenceItem,
} from '../data/clinical-consultation.models';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';

@Component({
  selector: 'app-patient-documents-page',
  imports: [
    CommonModule,
    FormsModule,
    ScDateTimePipe,
    ScButtonComponent,
    ScDocumentViewerComponent,
    ScEmptyStateComponent,
    ScErrorStateComponent,
    ScSkeletonComponent,
    ScStatusChipComponent,
  ],
  template: `
    <div class="space-y-6">
      <section class="rounded-card border border-border bg-surface p-4 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-semibold text-ink">
              Documentos clínicos y referencias
            </h2>
            <p class="text-xs text-text-muted">
              Consulte epicrisis, hojas de referencia y contrarreferencias disponibles.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <label for="doc-type-filter" class="text-xs font-medium text-text-muted">
              Tipo:
            </label>
            <select
              id="doc-type-filter"
              [(ngModel)]="typeFilter"
              (ngModelChange)="loadDocuments()"
              class="h-[40px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none"
            >
              <option value="">Todos los documentos</option>
              <option value="DISCHARGE_SUMMARY">Epicrisis</option>
              <option value="REFERRAL">Referencias</option>
              <option value="COUNTER_REFERRAL">Contrarreferencias</option>
            </select>
          </div>
        </div>
      </section>

      @if (references().length > 0) {
        <section class="space-y-3">
          <h3 class="text-sm font-semibold uppercase tracking-wide text-text-muted">
            Referencias registradas
          </h3>
          <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
            @for (ref of references(); track ref.referenceId) {
              <article class="rounded-card border border-border bg-surface p-4 shadow-sm">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p class="text-xs font-medium text-text-muted">
                      {{ ref.originEstablishment.name }}
                      @if (ref.destinationEstablishment) {
                        <span> → {{ ref.destinationEstablishment.name }}</span>
                      }
                    </p>
                    <h4 class="mt-0.5 text-sm font-semibold text-ink">
                      {{ ref.document.title }}
                    </h4>
                  </div>
                  <sc-status-chip
                    [status]="ref.hasCounterReference ? 'WITH_COUNTER' : 'WITHOUT_COUNTER'"
                  ></sc-status-chip>
                </div>

                @if (ref.reason) {
                  <p class="mt-2 text-xs text-ink">{{ ref.reason }}</p>
                }

                @if (!ref.hasCounterReference) {
                  <p class="mt-2 rounded-control bg-background px-2.5 py-1.5 text-xs text-text-muted">
                    No existe contrarreferencia vinculada explícitamente; esto no implica que la atención no haya ocurrido.
                  </p>
                }

                <div class="mt-3 flex flex-wrap gap-2">
                  <sc-button
                    variant="secondary"
                    icon="description"
                    (clicked)="openDocument(ref.document)"
                  >
                    Ver referencia
                  </sc-button>
                  @if (ref.hasCounterReference) {
                    <sc-button
                      variant="primary"
                      icon="swap_horiz"
                      (clicked)="openCounterReference(ref.referenceId)"
                    >
                      {{ strings.common.viewCounterReference }}
                    </sc-button>
                  }
                </div>
              </article>
            }
          </div>
        </section>
      }

      @if (loading()) {
        <sc-skeleton [rows]="4"></sc-skeleton>
      } @else if (error()) {
        <sc-error-state [message]="error()!" (retry)="load()"></sc-error-state>
      } @else if (status() === 'NOT_AUTHORIZED') {
        <sc-empty-state
          icon="lock"
          title="Documentos no incluidos en la autorización"
          [message]="strings.common.categoryNotAuthorized"
        ></sc-empty-state>
      } @else if (documents().length === 0) {
        <sc-empty-state
          icon="folder_open"
          title="Sin documentos disponibles"
          [message]="strings.common.categoryNotAvailable"
        ></sc-empty-state>
      } @else {
        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="space-y-3 xl:col-span-5">
            @for (doc of documents(); track doc.documentId) {
              <article
                class="rounded-card border bg-surface p-4 shadow-sm transition-colors"
                [ngClass]="selectedDocument()?.documentId === doc.documentId ? 'border-primary bg-primary-light' : 'border-border'"
              >
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <span class="rounded-chip bg-background px-2 py-0.5 text-xs font-medium text-text-muted">
                    {{ documentTypeLabel(doc.type) }}
                  </span>
                  <span class="text-xs text-text-muted">
                    {{ doc.date | scDateTime }}
                  </span>
                </div>

                <h4 class="mt-2 text-sm font-semibold text-ink">{{ doc.title }}</h4>
                <p class="mt-1 text-xs text-text-muted">
                  {{ doc.provenance.establishmentName }}
                  @if (doc.provenance.author) {
                    <span> · {{ doc.provenance.author }}</span>
                  }
                </p>

                <div class="mt-3 flex flex-wrap gap-2">
                  <sc-button
                    variant="secondary"
                    icon="visibility"
                    (clicked)="openDocument(doc)"
                  >
                    {{ strings.common.viewDocument }}
                  </sc-button>
                  <sc-button
                    variant="tertiary"
                    icon="source"
                    (clicked)="contextStore.openProvenance(doc.documentId)"
                  >
                    {{ strings.common.viewProvenance }}
                  </sc-button>
                </div>
              </article>
            }
          </div>

          <div class="xl:col-span-7">
            @if (selectedDocument(); as activeDoc) {
              <sc-document-viewer
                [title]="activeDoc.title"
                [establishmentName]="activeDoc.provenance.establishmentName"
                [recordedAt]="activeDoc.date"
                [author]="activeDoc.provenance.author"
                [contentType]="activeDoc.contentType"
                [contentAvailable]="activeDoc.contentAvailable"
                [blob]="viewerBlob()"
                [loading]="viewerLoading()"
                [errorMessage]="viewerError()"
              ></sc-document-viewer>
            } @else {
              <sc-empty-state
                icon="picture_as_pdf"
                title="Seleccione un documento"
                message="Elija un documento o referencia para visualizar su contenido."
              ></sc-empty-state>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class PatientDocumentsPageComponent {
  private readonly repo = inject(CLINICAL_CONSULTATION_REPOSITORY);
  readonly contextStore = inject(PatientContextStore);
  readonly strings = APP_STRINGS;

  typeFilter: ClinicalDocumentType | '' = '';

  readonly references = signal<ReferenceItem[]>([]);
  readonly documents = signal<ClinicalDocument[]>([]);
  readonly status = signal<InformationStatus>('AVAILABLE');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly selectedDocument = signal<ClinicalDocument | null>(null);
  readonly viewerBlob = signal<Blob | null>(null);
  readonly viewerLoading = signal(false);
  readonly viewerError = signal('');

  private loadedPatientId = '';

  constructor() {
    effect(() => {
      const id = this.contextStore.patientId();
      if (id && id !== this.loadedPatientId) {
        this.loadedPatientId = id;
        void this.load();
      }
    });
  }

  async load(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.selectedDocument.set(null);
    this.viewerBlob.set(null);
    this.viewerError.set('');
    try {
      const [docsRes, refsRes] = await Promise.all([
        firstValueFrom(
          this.repo.getDocuments(patientId, this.typeFilter || undefined, 1, 20),
        ),
        firstValueFrom(this.repo.getReferences(patientId)).catch(
          () => [] as ReferenceItem[],
        ),
      ]);
      this.documents.set(docsRes.items);
      this.status.set(docsRes.status);
      this.references.set(refsRes);
      if (docsRes.items.length > 0) {
        await this.openDocument(docsRes.items[0]);
      }
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async loadDocuments(): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const docsRes = await firstValueFrom(
        this.repo.getDocuments(patientId, this.typeFilter || undefined, 1, 20),
      );
      this.documents.set(docsRes.items);
      this.status.set(docsRes.status);
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  async openDocument(doc: ClinicalDocument): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.selectedDocument.set(doc);
    this.viewerBlob.set(null);
    this.viewerError.set('');
    if (!doc.contentAvailable) {
      return;
    }
    this.viewerLoading.set(true);
    try {
      const blob = await firstValueFrom(
        this.repo.getDocumentContent(patientId, doc.documentId),
      );
      this.viewerBlob.set(blob);
    } catch (err) {
      this.viewerError.set(parseApiError(err).message);
    } finally {
      this.viewerLoading.set(false);
    }
  }

  async openCounterReference(referenceId: string): Promise<void> {
    const patientId = this.contextStore.patientId();
    if (!patientId) {
      return;
    }
    this.viewerLoading.set(true);
    this.viewerError.set('');
    try {
      const counterDoc = await firstValueFrom(
        this.repo.getCounterReference(patientId, referenceId),
      );
      await this.openDocument(counterDoc);
    } catch (err) {
      this.viewerLoading.set(false);
      this.viewerError.set(parseApiError(err).message);
    }
  }

  documentTypeLabel(type: ClinicalDocumentType): string {
    switch (type) {
      case 'DISCHARGE_SUMMARY':
        return 'Epicrisis';
      case 'REFERRAL':
        return 'Referencia';
      case 'COUNTER_REFERRAL':
        return 'Contrarreferencia';
    }
  }
}
