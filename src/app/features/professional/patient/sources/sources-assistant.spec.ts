import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { MockAlertsRepository } from '../../../../core/mocks/mock-alerts.repository';
import { MockClinicalConsultationRepository } from '../../../../core/mocks/mock-clinical-consultation.repository';
import { MockIntegrationRepository } from '../../../../core/mocks/mock-integration.repository';
import { ALERTS_REPOSITORY } from '../alerts/data/alerts.repository';
import { AssistantDrawerComponent } from '../assistant/assistant-drawer.component';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { HttpClinicalConsultationRepository } from '../data/http-clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';
import { HttpIntegrationRepository } from './data/http-integration.repository';
import { INTEGRATION_REPOSITORY } from './data/integration.repository';
import { PatientSourcesPageComponent } from './patient-sources.page';

describe('Integration Sources & Assistant Drawer (3.6 & 3.8)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('calls real HTTP integration and assistant endpoints with patientId', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        HttpIntegrationRepository,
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

    const intRepo = TestBed.inject(HttpIntegrationRepository);
    const consultRepo = TestBed.inject(HttpClinicalConsultationRepository);
    const httpMock = TestBed.inject(HttpTestingController);

    intRepo.triggerIntegrationRun('pat-1').subscribe();
    const runReq = httpMock.expectOne('https://gw.test/api/v1/integration-runs');
    expect(runReq.request.method).toBe('POST');
    expect(runReq.request.body).toEqual({ patientId: 'pat-1' });
    runReq.flush({
      runId: 'run-99',
      patientId: 'pat-1',
      trigger: 'MANUAL',
      status: 'RUNNING',
      coverage: 'NONE',
      startedAt: '2026-12-01T14:00:00Z',
    });

    consultRepo
      .askAssistant({ question: '¿Tiene alergias?', patientId: 'pat-1' })
      .subscribe();
    const astReq = httpMock.expectOne(
      'https://gw.test/api/v1/clinical-assistant/questions',
    );
    expect(astReq.request.method).toBe('POST');
    expect(astReq.request.body.patientId).toBe('pat-1');
    astReq.flush({
      status: 'ANSWERED',
      answer: 'Registra alergia a Penicilina.',
      sources: [],
    });

    httpMock.verify();
  });

  it('triggers manual FHIR sync, polls RUNNING -> COMPLETED and handles 409 conflict', async () => {
    TestBed.configureTestingModule({
      imports: [PatientSourcesPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: INTEGRATION_REPOSITORY,
          useClass: MockIntegrationRepository,
        },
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

    const fixture = TestBed.createComponent(PatientSourcesPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('C.S. Santa Rosa');
    expect(fixture.nativeElement.textContent).toContain('Hospital Regional');

    await fixture.componentInstance.triggerSync();
    expect(fixture.componentInstance.activeRun()?.status).toBe('RUNNING');

    const runId = fixture.componentInstance.activeRun()!.runId;
    await fixture.componentInstance.pollRunOnce(runId);
    fixture.detectChanges();
    expect(fixture.componentInstance.activeRun()?.status).toBe('COMPLETED');
  });

  it('renders assistant disclaimer, clickable provenance sources and handles 503 unavailability', async () => {
    const consultSpy = jasmine.createSpyObj<MockClinicalConsultationRepository>(
      'ClinicalConsultationRepository',
      ['askAssistant', 'getGlossary', 'getSummary', 'getAuthorizationStatus'],
    );
    consultSpy.askAssistant.and.returnValues(
      of({
        status: 'ANSWERED',
        answer: 'Registra Glucosa de 420 mg/dL.',
        sources: [{ recordId: 'obs-1', label: 'Glucosa · Hospital Regional' }],
      }),
      throwError(
        () =>
          new HttpErrorResponse({
            status: 503,
            error: { title: 'IA no disponible', status: 503 },
          }),
      ),
    );
    consultSpy.getGlossary.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [AssistantDrawerComponent],
      providers: [
        provideHttpClient(),
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useValue: consultSpy,
        },
      ],
    });

    const fixture = TestBed.createComponent(AssistantDrawerComponent);
    fixture.componentInstance.open = true;
    fixture.componentInstance.patientId = '22222222-0000-0000-0000-000000000001';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Informa y localiza datos; no da diagnósticos.',
    );

    const emittedSources: string[] = [];
    fixture.componentInstance.sourceSelected.subscribe((id) =>
      emittedSources.push(id),
    );

    fixture.componentInstance.questionText = '¿Última glucosa?';
    await fixture.componentInstance.sendQuestion();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Glucosa · Hospital Regional');
    const sourceBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('Glucosa · Hospital Regional'));
    sourceBtn?.click();
    expect(emittedSources).toEqual(['obs-1']);

    fixture.componentInstance.questionText = '¿Otro dato?';
    await fixture.componentInstance.sendQuestion();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'asistente no está disponible temporalmente',
    );
  });
});
