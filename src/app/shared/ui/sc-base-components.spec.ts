import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ScButtonComponent,
  ScCategoryCardComponent,
  ScClinicalItemComponent,
  ScCoverageBannerComponent,
  ScDataTableComponent,
  ScPatientHeaderComponent,
  ScStatusChipComponent,
  ScTableColumn,
  ScToastService,
  ScTrendChartComponent,
} from './index';
import { Coverage, PatientHeaderData } from '../../core/models/clinical.models';

@Component({
  imports: [ScDataTableComponent],
  template: `
    <sc-data-table [columns]="cols" [rows]="rows">
      <ng-template #scRow let-row>
        <td class="px-4 py-2">{{ row.name }}</td>
        <td class="sc-tabular px-4 py-2 text-right">{{ row.score }}</td>
      </ng-template>
      <ng-template #scExpandable let-row>
        <div>Detalle {{ row.name }}</div>
      </ng-template>
    </sc-data-table>
  `,
})
class TableHostComponent {
  cols: ScTableColumn<{ name: string; score: number }>[] = [
    { key: 'name', header: 'Nombre', sortable: true, sortValue: (r) => r.name },
    {
      key: 'score',
      header: 'Valor',
      sortable: true,
      alignRight: true,
      sortValue: (r) => r.score,
    },
  ];
  rows = [
    { name: 'Beta', score: 10 },
    { name: 'Alfa', score: 25 },
  ];
}

describe('Base UI components', () => {
  it('renders status chips from design tokens map', () => {
    const fixture = TestBed.createComponent(ScStatusChipComponent);
    fixture.componentInstance.status = 'EMERGENCY_ACTIVE';
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Emergencia activa');
    expect(el.textContent).toContain('emergency');
  });

  it('disables sc-button while loading and surfaces disabledReason', () => {
    const fixture = TestBed.createComponent(ScButtonComponent);
    fixture.componentInstance.disabled = true;
    fixture.componentInstance.disabledReason = 'Sin autorización';
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;
    expect(button.disabled).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('Sin autorización');
  });

  it('renders clinical item provenance without asserting absence on category NOT_AVAILABLE', () => {
    const itemFixture = TestBed.createComponent(ScClinicalItemComponent);
    itemFixture.componentInstance.title = 'Penicilina';
    itemFixture.componentInstance.provenance = {
      sourceId: 'fuente-a',
      establishmentName: 'C.S. Santa Rosa',
      recordedAt: '2026-12-01T10:00:00Z',
      author: 'Dr. Luis Mendoza',
      validationStatus: 'VALIDATED',
    };
    itemFixture.detectChanges();
    expect(itemFixture.nativeElement.textContent).toContain('C.S. Santa Rosa');
    expect(itemFixture.nativeElement.textContent).toContain('Dr. Luis Mendoza');

    const catFixture = TestBed.createComponent(ScCategoryCardComponent);
    catFixture.componentInstance.title = 'Alergias';
    catFixture.componentInstance.status = 'NOT_AVAILABLE';
    catFixture.detectChanges();
    expect(catFixture.nativeElement.textContent).toContain(
      'Esto no indica ausencia clínica',
    );
  });

  it('renders partial coverage banner with failing source details', () => {
    const coverage: Coverage = {
      status: 'PARTIAL',
      lastUpdatedAt: '2026-10-09T10:42:00Z',
      sources: [
        { sourceId: 'fuente-a', name: 'C.S. Santa Rosa', status: 'RESPONDED' },
        {
          sourceId: 'fuente-b',
          name: 'Hospital Regional',
          status: 'UNAVAILABLE',
          lastUpdatedAt: '2026-10-09T10:42:00Z',
        },
      ],
    };
    const fixture = TestBed.createComponent(ScCoverageBannerComponent);
    fixture.componentInstance.coverage = coverage;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'No disponible: Hospital Regional no respondió',
    );
  });

  it('renders SVG trend chart with reference band and unit tooltip', () => {
    const fixture = TestBed.createComponent(ScTrendChartComponent);
    fixture.componentInstance.title = 'Glucosa';
    fixture.componentInstance.unit = 'mg/dL';
    fixture.componentInstance.referenceLow = 70;
    fixture.componentInstance.referenceHigh = 100;
    fixture.componentInstance.points = [
      {
        value: 165,
        effectiveAt: '2026-07-15T13:30:00Z',
        establishmentName: 'C.S. Santa Rosa',
      },
      {
        value: 420,
        effectiveAt: '2026-11-26T03:10:00Z',
        establishmentName: 'Hospital Regional',
      },
    ];
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('polyline')).toBeTruthy();
    expect(el.querySelector('rect')).toBeTruthy();
    expect(el.textContent).toContain('165 mg/dL');
  });

  it('supports sorting and expandable detail rows in sc-data-table', () => {
    const fixture = TestBed.createComponent(TableHostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const expandBtn = el.querySelector(
      'button[aria-label="Ver detalle de fila"]',
    ) as HTMLButtonElement;
    expandBtn.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Detalle Beta');

    const sortBtn = el.querySelector('thead button') as HTMLButtonElement;
    sortBtn.click();
    fixture.detectChanges();
    const firstRowCell = el.querySelectorAll('tbody tr td')[1];
    expect(firstRowCell.textContent?.trim()).toBe('Alfa');
  });

  it('renders sc-patient-header and manages toast lifecycle', () => {
    const header: PatientHeaderData = {
      patientId: 'p-1',
      fullName: 'Rosa Huamán',
      maskedDocument: '****0001',
      age: 52,
      authorization: 'EMERGENCY_ACTIVE',
      authorizationValidUntil: '2026-12-03T05:13:43Z',
      allergiesSummary: ['Penicilina'],
      allergiesStatus: 'AVAILABLE',
    };
    const fixture = TestBed.createComponent(ScPatientHeaderComponent);
    fixture.componentInstance.header = header;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rosa Huamán');
    expect(fixture.nativeElement.textContent).toContain('Penicilina');
    expect(fixture.nativeElement.textContent).toContain(
      'Acceso de emergencia hasta',
    );

    const toastService = TestBed.inject(ScToastService);
    toastService.show('Guardado correctamente', 'success', 0);
    expect(toastService.items().length).toBe(1);
    toastService.dismiss(toastService.items()[0].id);
    expect(toastService.items().length).toBe(0);
  });
});
