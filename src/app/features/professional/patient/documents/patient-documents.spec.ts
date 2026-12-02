import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { MockAlertsRepository } from '../../../../core/mocks/mock-alerts.repository';
import { MockClinicalConsultationRepository } from '../../../../core/mocks/mock-clinical-consultation.repository';
import { ALERTS_REPOSITORY } from '../alerts/data/alerts.repository';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { HttpClinicalConsultationRepository } from '../data/http-clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';
import { PatientDocumentsPageComponent } from './patient-documents.page';

describe('Patient Documents & References Page (3.4)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('requests binary blob from document content endpoint', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        HttpClinicalConsultationRepository,
        {
          provide: APP_CONFIG,
          useValue: {
            apiBaseUrl: 'https://gw.test',
            timeoutMs: 75000,
            useMocks: false,
          },
        },
      ],
    });

    const repo = TestBed.inject(HttpClinicalConsultationRepository);
    const httpMock = TestBed.inject(HttpTestingController);

    let received: Blob | null = null;
    repo.getDocumentContent('p-1', 'doc-1').subscribe((b) => {
      received = b;
    });

    const req = httpMock.expectOne(
      'https://gw.test/api/v1/patients/p-1/documents/doc-1/content',
    );
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['pdf'], { type: 'application/pdf' }));

    expect(received).not.toBeNull();
    httpMock.verify();
  });

  it('renders references, counter-reference button, and safe unavailability message', async () => {
    TestBed.configureTestingModule({
      imports: [PatientDocumentsPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useClass: MockClinicalConsultationRepository,
        },
        {
          provide: ALERTS_REPOSITORY,
          useClass: MockAlertsRepository,
        },
        PatientContextStore,
      ],
    });

    const context = TestBed.inject(PatientContextStore);
    await context.load('22222222-0000-0000-0000-000000000001');

    const fixture = TestBed.createComponent(PatientDocumentsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Epicrisis de emergencia');
    expect(fixture.nativeElement.textContent).toContain('Ver contrarreferencia');
    expect(fixture.nativeElement.textContent).toContain(
      'No existe contrarreferencia vinculada explícitamente',
    );

    await fixture.componentInstance.openCounterReference('ref-1');
    fixture.detectChanges();
    expect(fixture.componentInstance.selectedDocument()?.type).toBe(
      'COUNTER_REFERRAL',
    );

    const unavailableDoc = fixture.componentInstance
      .documents()
      .find((d) => !d.contentAvailable);
    expect(unavailableDoc).toBeDefined();
    await fixture.componentInstance.openDocument(unavailableDoc!);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'El contenido binario del documento no está disponible',
    );
  });
});
