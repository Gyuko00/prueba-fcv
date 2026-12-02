import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/api-error';
import { PagedModel } from '../../core/http/paged-model';
import { Alerta } from '../../shared/alerta/alerta';
import { BadgeEstado } from '../../shared/badge-estado/badge-estado';
import { Paginador } from '../../shared/paginador/paginador';
import { textoError } from '../../shared/util/errores-formulario';
import { FormulasApi } from './data-access/formulas-api.service';
import { EstadoFormula, FormulaResumen } from './data-access/formulas.models';

const TAMANO = 20;

@Component({
  selector: 'app-formulas-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Alerta, BadgeEstado, Paginador],
  templateUrl: './formulas.page.html',
})
export class FormulasPage {
  private readonly api = inject(FormulasApi);
  protected readonly esMedico = inject(AuthService).tieneRol('MEDICO');

  protected readonly filtros = new FormGroup({
    documento: new FormControl('', { nonNullable: true, validators: [Validators.pattern(/^[0-9]{5,15}$/)] }),
    estado: new FormControl<EstadoFormula | ''>('', { nonNullable: true }),
  });

  protected readonly pagina = signal<PagedModel<FormulaResumen> | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly errorDocumento = () =>
    textoError(this.filtros.controls.documento, { pattern: 'El documento tiene de 5 a 15 dígitos.' });

  constructor() {
    this.cargar(0);
  }

  protected filtrar(): void {
    this.filtros.markAllAsTouched();
    if (this.filtros.invalid) return;
    this.cargar(0);
  }

  protected cargar(page: number): void {
    const { documento, estado } = this.filtros.getRawValue();
    this.cargando.set(true);
    this.error.set(null);
    this.api.listar({ documento: documento.trim(), estado: estado || undefined, page, size: TAMANO }).subscribe({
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
}
