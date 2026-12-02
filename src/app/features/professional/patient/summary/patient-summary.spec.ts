import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '../../../../core/config/app-config';
import { MockAlertsRepository } from '../../../../core/mocks/mock-alerts.repository';
import { MockClinicalConsultationRepository } from '../../../../core/mocks/mock-clinical-consultation.repository';
import { ALERTS_REPOSITORY } from '../alerts/data/alerts.repository';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../data/clinical-consultation.repository';
import { HttpClinicalConsultationRepository } from '../data/http-clinical-consultation.repository';
import { PatientContextStore } from '../shell/patient-context.store';
import { PatientSummaryPageComponent } from './patient-summary.page';
import { ProvenanceDrawerComponent } from './provenance-drawer.component';

describe('Patient Summary Reference Screen (3.1 & 3.2)', () => {
  it('calls real HTTP endpoints with patientId in HttpClinicalConsultationRepository', async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: APP_CONFIG,
          useValue: {
            apiBaseUrl: 'https://saludconecta-api-gateway.onrender.com',
            useMocks: false,
            timeoutMs: 75000,
          },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
        HttpClinicalConsultationRepository,
      ],
    });
    const repo = TestBed.inject(HttpClinicalConsultationRepository);
    const controller = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(repo.getSummary('pat-1'));
    const req = controller.expectOne(
      'https://saludconecta-api-gateway.onrender.com/api/v1/patients/pat-1/summary',
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      patientId: 'pat-1',
      coverage: { status: 'COMPLETE', sources: [] },
      allergies: { status: 'AVAILABLE', items: [] },
      conditions: { status: 'AVAILABLE', items: [] },
      medications: { status: 'AVAILABLE', items: [] },
      latestObservations: { status: 'AVAILABLE', items: [] },
    });
    const res = await promise;
    expect(res.patientId).toBe('pat-1');
    controller.verify();
  });

  it('renders 4 categories, HIGH alert banner, provenance line, and provenance drawer for Rosa', async () => {
    await TestBed.configureTestingModule({
      imports: [PatientSummaryPageComponent, ProvenanceDrawerComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useClass: MockClinicalConsultationRepository,
        },
        { provide: ALERTS_REPOSITORY, useClass: MockAlertsRepository },
      ],
    }).compileComponents();

    const store = TestBed.inject(PatientContextStore);
    await store.load('22222222-0000-0000-0000-000000000001');

    const fixture = TestBed.createComponent(PatientSummaryPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Penicilina');
    expect(el.textContent).toContain('Diabetes mellitus tipo 2');
    expect(el.textContent).toContain('Metformina 850 mg');
    expect(el.textContent).toContain('420 mg/dL');
    expect(el.textContent).toContain('C.S. Santa Rosa');
    expect(el.textContent).toContain('Hospital Regional');
    expect(el.textContent).toContain('alerta(s) de prioridad alta sin revisar');

    const drawerFixture = TestBed.createComponent(ProvenanceDrawerComponent);
    drawerFixture.componentInstance.patientId =
      '22222222-0000-0000-0000-000000000001';
    drawerFixture.componentInstance.recordId =
      '1348df1a-20dd-4374-b978-fd44723991dc';
    drawerFixture.detectChanges();
    await drawerFixture.componentInstance.loadDetail();
    drawerFixture.detectChanges();
    expect(drawerFixture.nativeElement.textContent).toContain('Martín Vega');
    expect(drawerFixture.nativeElement.textContent).toContain('fuente-b');
  });

  it('shows partial coverage banner, NOT_AVAILABLE, and NOT_AUTHORIZED without affirming absence', async () => {
    await TestBed.configureTestingModule({
      imports: [PatientSummaryPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useClass: MockClinicalConsultationRepository,
        },
        { provide: ALERTS_REPOSITORY, useClass: MockAlertsRepository },
      ],
    }).compileComponents();

    const store = TestBed.inject(PatientContextStore);
    await store.load('22222222-0000-0000-0000-000000000002');

    const fixture = TestBed.createComponent(PatientSummaryPageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain(
      'No disponible: Hospital Regional no respondió',
    );
    expect(el.textContent).toContain('Esto no indica ausencia clínica');
    expect(el.textContent).toContain(
      'Su autorización vigente no incluye el acceso a esta categoría clínica.',
    );
  });

  it('handles 403 without consent cleanly', async () => {
    await TestBed.configureTestingModule({
      imports: [PatientSummaryPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useClass: MockClinicalConsultationRepository,
        },
        { provide: ALERTS_REPOSITORY, useClass: MockAlertsRepository },
      ],
    }).compileComponents();

    const store = TestBed.inject(PatientContextStore);
    await store.load('99999999-0000-0000-0000-000000000999');

    const fixture = TestBed.createComponent(PatientSummaryPageComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Sin consentimiento ni acceso de emergencia vigente',
    );
  });
});
