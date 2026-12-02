import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../core/config/app-config';
import { MockAdminRepository } from '../../core/mocks/mock-admin.repository';
import { ADMIN_REPOSITORY } from './data/admin.repository';
import { HttpAdminRepository } from './data/http-admin.repository';
import { EmergencyReviewsPageComponent } from './emergency-reviews/emergency-reviews.page';
import { ProfessionalDetailPageComponent } from './professionals/professional-detail.page';
import { ProfessionalsListPageComponent } from './professionals/professionals-list.page';
import { RegisterProfessionalModalComponent } from './professionals/register-professional-modal.component';

describe('Admin Portal Pages (4.1 - 4.4)', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('calls real IAM and Consent admin endpoints with reviewStatus query parameter', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        HttpAdminRepository,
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

    const repo = TestBed.inject(HttpAdminRepository);
    const httpMock = TestBed.inject(HttpTestingController);

    repo.getEmergencyAccesses('PENDING', 1, 20).subscribe();
    const eaReq = httpMock.expectOne(
      (r) =>
        r.url === 'https://gw.test/api/v1/emergency-accesses' &&
        r.params.get('reviewStatus') === 'PENDING' &&
        r.params.get('page') === '1',
    );
    expect(eaReq.request.method).toBe('GET');
    eaReq.flush({ items: [], page: 1, size: 20, total: 0 });

    repo
      .deactivateProfessional('prof-1', 'Cese de funciones')
      .subscribe();
    const deactReq = httpMock.expectOne(
      'https://gw.test/api/v1/professional-accounts/prof-1/deactivation',
    );
    expect(deactReq.request.method).toBe('PATCH');
    expect(deactReq.request.body).toEqual({ reason: 'Cese de funciones' });
    deactReq.flush({
      accountId: 'prof-1',
      fullName: 'Luis Mendoza',
      documentNumber: '40000001',
      email: 'luis@test.pe',
      profession: 'PHYSICIAN',
      establishment: { establishmentId: 'e-1', name: 'C.S. Santa Rosa' },
      status: 'INACTIVE',
    });

    httpMock.verify();
  });

  it('lists professionals and registers a new professional account', async () => {
    TestBed.configureTestingModule({
      imports: [ProfessionalsListPageComponent, RegisterProfessionalModalComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ADMIN_REPOSITORY,
          useClass: MockAdminRepository,
        },
      ],
    });

    const fixture = TestBed.createComponent(ProfessionalsListPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Luis Mendoza Paredes');

    fixture.componentInstance.modalOpen.set(true);
    fixture.detectChanges();

    const modalDe = fixture.debugElement.children.find(
      (d) => d.componentInstance instanceof RegisterProfessionalModalComponent,
    );
    const modal = modalDe!.componentInstance as RegisterProfessionalModalComponent;
    modal.documentNumber = '40999999';
    modal.firstNames = 'Sofía';
    modal.lastNames = 'Ríos';
    modal.email = 'sofia.rios@demo.saludconecta.pe';
    modal.establishmentId = '11111111-0000-0000-0000-000000000001';
    modal.temporaryPassword = 'Password123';
    await modal.submit();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sofía Ríos');
  });

  it('deactivates a professional from detail page with mandatory reason', async () => {
    TestBed.configureTestingModule({
      imports: [ProfessionalDetailPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ADMIN_REPOSITORY,
          useClass: MockAdminRepository,
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({
                accountId: '01a2346b-b3c7-758e-829d-179a811cc597',
              }),
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(ProfessionalDetailPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Luis Mendoza Paredes');

    fixture.componentInstance.deactivationReason = 'Fin de contrato asistencial';
    await fixture.componentInstance.confirmDeactivation();
    fixture.detectChanges();

    expect(fixture.componentInstance.account()?.status).toBe('INACTIVE');
  });

  it('reviews a pending emergency access as JUSTIFIED after validating observation', async () => {
    TestBed.configureTestingModule({
      imports: [EmergencyReviewsPageComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ADMIN_REPOSITORY,
          useClass: MockAdminRepository,
        },
      ],
    });

    const fixture = TestBed.createComponent(EmergencyReviewsPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Jorge Quispe');

    fixture.componentInstance.observation = 'ok';
    await fixture.componentInstance.submitReview();
    expect(fixture.componentInstance.reviewError()).toContain('al menos 5');

    fixture.componentInstance.decision = 'JUSTIFIED';
    fixture.componentInstance.observation =
      'Se verificó ingreso en libro de emergencias.';
    await fixture.componentInstance.submitReview();
    fixture.detectChanges();

    expect(fixture.componentInstance.selected()?.reviewStatus).toBe('JUSTIFIED');
  });
});
