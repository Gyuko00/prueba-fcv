import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { EntregaResponse } from '../../data-access/formulas.models';

@Component({
  selector: 'app-historial-entregas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  template: `
    @if (entregas().length === 0) {
      <p class="vacio">Aún no se han registrado entregas para esta fórmula.</p>
    } @else {
      <div class="tabla-contenedor" role="region" aria-label="Historial de entregas" tabindex="0">
        <table class="tabla">
          <thead>
            <tr>
              <th scope="col">Fecha</th>
              <th scope="col">Medicamento</th>
              <th scope="col">Lote</th>
              <th scope="col" class="num">Cantidad</th>
              <th scope="col">Usuario</th>
            </tr>
          </thead>
          <tbody>
            @for (e of entregas(); track e.id) {
              <tr>
                <td>{{ e.entregadaEn | date: 'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ e.medicamentoNombre }}</td>
                <td>{{ e.loteCodigo }}</td>
                <td class="num">{{ e.cantidad }}</td>
                <td>{{ e.usuario }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .vacio {
      margin: 0;
      color: var(--tinta-suave);
    }
  `,
})
export class HistorialEntregas {
  readonly entregas = input.required<EntregaResponse[]>();
}
