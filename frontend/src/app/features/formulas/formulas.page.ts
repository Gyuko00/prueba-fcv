import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-formulas-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Fórmulas</h1>`,
})
export class FormulasPage {}
