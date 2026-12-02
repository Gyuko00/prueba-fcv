import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-pacientes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>Pacientes</h1>`,
})
export class PacientesPage {}
