import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-paginador',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPaginas() > 1) {
      <nav class="paginador" aria-label="Paginación">
        <button type="button" class="boton-secundario" [disabled]="pagina() === 0" (click)="cambiar.emit(pagina() - 1)">
          Anterior
        </button>
        <span aria-live="polite">Página {{ pagina() + 1 }} de {{ totalPaginas() }} ({{ total() }} registros)</span>
        <button
          type="button"
          class="boton-secundario"
          [disabled]="pagina() + 1 >= totalPaginas()"
          (click)="cambiar.emit(pagina() + 1)"
        >
          Siguiente
        </button>
      </nav>
    }
  `,
  styles: `
    .paginador {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem 1rem;
    }
  `,
})
export class Paginador {
  /** Índice de página base 0. */
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly total = input(0);
  readonly cambiar = output<number>();
}
