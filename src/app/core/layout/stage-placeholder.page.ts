import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ScEmptyStateComponent } from '../../shared/ui';

@Component({
  selector: 'app-stage-placeholder-page',
  imports: [ScEmptyStateComponent],
  template: `
    <sc-empty-state
      icon="construction"
      [title]="title"
      message="Esta sección se implementará en la siguiente etapa del plan."
    ></sc-empty-state>
  `,
})
export class StagePlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly title =
    (this.route.snapshot.data['title'] as string | undefined) ?? 'Módulo';
}
