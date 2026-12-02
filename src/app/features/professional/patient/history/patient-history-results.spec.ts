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
import { PatientResultsPageComponent } from '../results/patient-results.page';
import { PatientContextStore } from '../shell/patient-context.store';
import { PatientHistoryPageComponent } from './patient-history.page';

describe('Patient History & Results Pages (3.2 & 3.3)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('calls consultation endpoints with 1-based pagination and filter params', () => {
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

    repo
      .getHistory('p-1', { establishmentId: 'e-1', from: '2026-01-01' })
      .subscribe();
    const histReq = httpMock.expectOne(
      (r) =>
        r.url === 'https://gw.test/api/v1/patients/p-1/history' &&
        r.params.get('page') === '1' &&
        r.params.get('establishmentId') === 'e-1' &&
        r.params.get('from') === '2026-01-01',
    );
    expect(histReq.request.method).toBe('GET');
    histReq.flush({ status: 'AVAILABLE', items: [], page: 1, size: 20, total: 0 });

    repo.getObservationSeries('p-1', '2345-7').subscribe();
    const seriesReq = httpMock.expectOne(
      'https://gw.test/api/v1/patients/p-1/observations/series?code=2345-7',
    );
    expect(seriesReq.request.method).toBe('GET');
    seriesReq.flush({
      code: '2345-7',
      display: 'Glucosa',
      unit: 'mg/dL',
      points: [],
    });

    httpMock.verify();
  });

  it('renders chronological history entries and filters by establishment', async () => {
    TestBed.configureTestingModule({
      imports: [PatientHistoryPageComponent],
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

    const fixture = TestBed.createComponent(PatientHistoryPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Hiperglicemia severa');
    expect(fixture.nativeElement.textContent).toContain('Control ambulatorio');

    fixture.componentInstance.establishmentId =
      '11111111-0000-0000-0000-000000000002';
    await fixture.componentInstance.load();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Hiperglicemia severa');
    expect(fixture.nativeElement.textContent).not.toContain('Control ambulatorio');
  });

  it('renders lab results table, auto-loads SVG trend chart and handles NOT_AUTHORIZED', async () => {
    TestBed.configureTestingModule({
      imports: [PatientResultsPageComponent],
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

    const fixture = TestBed.createComponent(PatientResultsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Glucosa');
    expect(fixture.nativeElement.textContent).toContain('420 mg/dL');
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();

    await context.load('22222222-0000-0000-0000-000000000002');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'no incluidos en la autorización',
    );
  });
});
