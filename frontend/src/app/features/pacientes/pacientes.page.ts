import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/api-error';
import { PagedModel } from '../../core/http/paged-model';
import { Alerta } from '../../shared/alerta/alerta';
import { DialogoConfirmacion } from '../../shared/dialogo-confirmacion/dialogo-confirmacion';
import { Paginador } from '../../shared/paginador/paginador';
import { PacientesApi } from './data-access/pacientes-api.service';
import { PacienteResponse } from './data-access/pacientes.models';

const TAMANO = 20;

@Component({
  selector: 'app-pacientes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Alerta, DialogoConfirmacion, Paginador],
  templateUrl: './pacientes.page.html',
})
export class PacientesPage {
  private readonly api = inject(PacientesApi);
  private readonly auth = inject(AuthService);

  /** Solo el REGENTE escribe; el MEDICO consulta. */
  protected readonly puedeEscribir = computed(() => this.auth.tieneRol('REGENTE'));

  protected readonly q = new FormControl('', { nonNullable: true });
  protected readonly pagina = signal<PagedModel<PacienteResponse> | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly errorEliminar = signal<ApiError | null>(null);
  protected readonly mensaje = signal<string | null>(history.state?.mensaje ?? null);
  protected readonly porEliminar = signal<PacienteResponse | null>(null);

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
    const paciente = this.porEliminar();
    if (!paciente) return;
    this.porEliminar.set(null);
    this.errorEliminar.set(null);
    this.mensaje.set(null);
    this.api.eliminar(paciente.id).subscribe({
      next: () => {
        this.mensaje.set(`Paciente ${paciente.nombre} eliminado.`);
        this.cargar(this.pagina()?.page.number ?? 0);
      },
      error: (e: ApiError) => this.errorEliminar.set(e),
    });
  }
}
