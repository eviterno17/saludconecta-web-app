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
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';
import { ALERTS_REPOSITORY } from './data/alerts.repository';
import { HttpAlertsRepository } from './data/http-alerts.repository';
import { PatientAlertsPageComponent } from './patient-alerts.page';

describe('Patient Alerts & Review Page (3.5)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('calls alert endpoints and posts clinical review via HTTP repository', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        HttpAlertsRepository,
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

    const repo = TestBed.inject(HttpAlertsRepository);
    const httpMock = TestBed.inject(HttpTestingController);

    repo
      .getPatientAlerts('p-1', { priority: 'HIGH', status: 'NEW' })
      .subscribe();
    const listReq = httpMock.expectOne(
      (r) =>
        r.url === 'https://gw.test/api/v1/patients/p-1/alerts' &&
        r.params.get('priority') === 'HIGH' &&
        r.params.get('status') === 'NEW',
    );
    expect(listReq.request.method).toBe('GET');
    listReq.flush({ items: [] });

    repo
      .createAlertReview('a-1', {
        decision: 'CONFIRMED',
        observation: 'Se valida glucosa crítica y se ajusta terapia.',
      })
      .subscribe();
    const revReq = httpMock.expectOne(
      'https://gw.test/api/v1/alerts/a-1/reviews',
    );
    expect(revReq.request.method).toBe('POST');
    expect(revReq.request.body.decision).toBe('CONFIRMED');
    revReq.flush({
      reviewId: 'r-1',
      decision: 'CONFIRMED',
      observation: 'Se valida glucosa crítica y se ajusta terapia.',
      reviewer: { id: 'u-1', fullName: 'Luis Mendoza' },
      reviewedAt: '2026-12-01T15:00:00Z',
    });

    httpMock.verify();
  });

  it('displays prioritized alerts, blocks short review and updates alert badge after review', async () => {
    TestBed.configureTestingModule({
      imports: [PatientAlertsPageComponent],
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
    expect(context.newAlertsCount()).toBe(2);

    const fixture = TestBed.createComponent(PatientAlertsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Glucosa crítica');
    expect(fixture.nativeElement.textContent).toContain('Hospital Regional');

    fixture.componentInstance.reviewObservation = 'abc';
    await fixture.componentInstance.submitReview();
    fixture.detectChanges();
    expect(fixture.componentInstance.reviewError()).toContain('al menos 5');

    fixture.componentInstance.reviewDecision = 'CONFIRMED';
    fixture.componentInstance.reviewObservation =
      'Se repite glucemia capilar y se inicia hidratación.';
    await fixture.componentInstance.submitReview();
    fixture.detectChanges();

    expect(context.newAlertsCount()).toBe(1);
    expect(fixture.componentInstance.reviews().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain(
      'Se repite glucemia capilar',
    );
  });

  it('shows safe empty alerts message without claiming absence of risk', async () => {
    TestBed.configureTestingModule({
      imports: [PatientAlertsPageComponent],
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
    await context.load('22222222-0000-0000-0000-000000000002');

    const fixture = TestBed.createComponent(PatientAlertsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Esto no descarta riesgos clínicos',
    );
  });
});
