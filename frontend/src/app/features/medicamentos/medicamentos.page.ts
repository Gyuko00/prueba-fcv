import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-medicamentos-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Medicamentos e inventario</h1>`,
})
export class MedicamentosPage {}
