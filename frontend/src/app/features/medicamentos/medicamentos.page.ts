import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { PagedModel } from '../../core/http/paged-model';
import { Alerta } from '../../shared/alerta/alerta';
import { DialogoConfirmacion } from '../../shared/dialogo-confirmacion/dialogo-confirmacion';
import { Paginador } from '../../shared/paginador/paginador';
import { MedicamentosApi } from './data-access/medicamentos-api.service';
import { MedicamentoResponse } from './data-access/medicamentos.models';

const TAMANO = 20;

@Component({
  selector: 'app-medicamentos-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Alerta, DialogoConfirmacion, Paginador],
  templateUrl: './medicamentos.page.html',
})
export class MedicamentosPage {
  private readonly api = inject(MedicamentosApi);

  protected readonly q = new FormControl('', { nonNullable: true });
  protected readonly pagina = signal<PagedModel<MedicamentoResponse> | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly errorEliminar = signal<ApiError | null>(null);
  protected readonly mensaje = signal<string | null>(history.state?.mensaje ?? null);
  protected readonly porEliminar = signal<MedicamentoResponse | null>(null);

  constructor() {
    this.cargar(0);
  }

  protected cargar(page: number): void {
    this.cargando.set(true);
    this.error.set(null);
    this.api.listar({ q: this.q.value.trim(), page, size: TAMANO }).subscribe({
      next: (p) => {
        this.pagina.set(p);
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.error.set(e);
        this.cargando.set(false);
      },
    });
  }

  protected eliminar(): void {
    const medicamento = this.porEliminar();
    if (!medicamento) return;
    this.porEliminar.set(null);
    this.errorEliminar.set(null);
    this.mensaje.set(null);
    this.api.eliminar(medicamento.id).subscribe({
      next: () => {
        this.mensaje.set(`Medicamento ${medicamento.nombre} eliminado.`);
        this.cargar(this.pagina()?.page.number ?? 0);
      },
      error: (e: ApiError) => this.errorEliminar.set(e),
    });
  }
}
