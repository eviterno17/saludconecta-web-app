import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TokenSessionStorage } from '../../../core/auth/token-session.storage';
import { APP_CONFIG } from '../../../core/config/app-config';
import { MockAlertsRepository } from '../../../core/mocks/mock-alerts.repository';
import { MockClinicalConsultationRepository } from '../../../core/mocks/mock-clinical-consultation.repository';
import { MockConsentProfessionalRepository } from '../../../core/mocks/mock-consent-professional.repository';
import { CONSENT_PROFESSIONAL_REPOSITORY } from '../access-requests/data/consent-professional.repository';
import { HttpConsentProfessionalRepository } from '../access-requests/data/http-consent-professional.repository';
import { EmergencyAccessModalComponent } from '../access-requests/emergency-access-modal.component';
import { RequestAccessModalComponent } from '../access-requests/request-access-modal.component';
import { SentRequestsPageComponent } from '../access-requests/sent-requests.page';
import { ALERTS_REPOSITORY } from '../patient/alerts/data/alerts.repository';
import { CLINICAL_CONSULTATION_REPOSITORY } from '../patient/data/clinical-consultation.repository';
import { ProfessionalHomePageComponent } from './professional-home.page';
import { RecentPatientsStore } from './recent-patients.store';

describe('Professional Home, Requests & Emergency Access (3.0)', () => {
  it('sends page=1 by default in HttpConsentProfessionalRepository', async () => {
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
        HttpConsentProfessionalRepository,
      ],
    });
    const repo = TestBed.inject(HttpConsentProfessionalRepository);
    const controller = TestBed.inject(HttpTestingController);

    const promise = firstValueFrom(repo.getSentAccessRequests('PENDING'));
    const req = controller.expectOne(
      (r) =>
        r.url ===
          'https://saludconecta-api-gateway.onrender.com/api/v1/access-requests' &&
        r.params.get('page') === '1' &&
        r.params.get('status') === 'PENDING',
    );
    req.flush({ items: [], page: 1, size: 20, total: 0 });
    const res = await promise;
    expect(res.page).toBe(1);
    controller.verify();
  });

  it('shows only emergency access with explanation when patient has no account (Jorge)', async () => {
    await TestBed.configureTestingModule({
      imports: [ProfessionalHomePageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CONSENT_PROFESSIONAL_REPOSITORY,
          useClass: MockConsentProfessionalRepository,
        },
        {
          provide: CLINICAL_CONSULTATION_REPOSITORY,
          useClass: MockClinicalConsultationRepository,
        },
        { provide: ALERTS_REPOSITORY, useClass: MockAlertsRepository },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ProfessionalHomePageComponent);
    fixture.componentInstance.documentType = 'DNI';
    fixture.componentInstance.documentNumber = '70000003';
    await fixture.componentInstance.search();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Jorge Quispe');
    expect(text).toContain('no tiene cuenta activa');
    expect(text).toContain('Acceso de emergencia');
    expect(text).not.toContain('Solicitar acceso');
  });

  it('validates justification lengths for access request (>=10) and emergency (>=20)', async () => {
    await TestBed.configureTestingModule({
      imports: [RequestAccessModalComponent, EmergencyAccessModalComponent],
      providers: [
        provideHttpClient(),
        {
          provide: CONSENT_PROFESSIONAL_REPOSITORY,
          useClass: MockConsentProfessionalRepository,
        },
      ],
    }).compileComponents();

    const reqFixture = TestBed.createComponent(RequestAccessModalComponent);
    reqFixture.componentInstance.patient = {
      found: true,
      patientId: '22222222-0000-0000-0000-000000000002',
      fullName: 'Pedro Quispe',
      maskedDocument: '****0002',
      hasAccount: true,
    };
    reqFixture.componentInstance.justification = 'Corto';
    expect(reqFixture.componentInstance.isValid).toBeFalse();
    reqFixture.componentInstance.justification =
      'Control ambulatorio de medicina general';
    expect(reqFixture.componentInstance.isValid).toBeTrue();

    const eaFixture = TestBed.createComponent(EmergencyAccessModalComponent);
    eaFixture.componentInstance.patient = reqFixture.componentInstance.patient;
    eaFixture.componentInstance.justification = 'Muy corto';
    eaFixture.componentInstance.password = 'Demo1234!';
    expect(eaFixture.componentInstance.isValid).toBeFalse();
    eaFixture.componentInstance.justification =
      'Paciente ingresa inconsciente con riesgo vital inmediato.';
    expect(eaFixture.componentInstance.isValid).toBeTrue();
  });

  it('caps RecentPatientsStore at 10 entries in memory and clears on logout', () => {
    TestBed.configureTestingModule({});
    const store = TestBed.inject(RecentPatientsStore);
    const storage = TestBed.inject(TokenSessionStorage);

    for (let i = 1; i <= 12; i++) {
      store.recordFromSearch({
        found: true,
        patientId: `p-${i}`,
        fullName: `Paciente ${i}`,
        maskedDocument: `****00${i}`,
        hasAccount: true,
      });
    }
    expect(store.items().length).toBe(10);
    expect(store.items()[0].patientId).toBe('p-12');

    storage.clear();
    expect(store.items().length).toBe(0);
  });

  it('loads and filters SentRequestsPage table', async () => {
    await TestBed.configureTestingModule({
      imports: [SentRequestsPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: CONSENT_PROFESSIONAL_REPOSITORY,
          useClass: MockConsentProfessionalRepository,
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SentRequestsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rosa Huamán');
    expect(fixture.nativeElement.textContent).toContain('Lucía Torres');

    fixture.componentInstance.statusFilter = 'PENDING';
    await fixture.componentInstance.load();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Rosa Huamán');
    expect(fixture.nativeElement.textContent).toContain('Lucía Torres');
  });
});
