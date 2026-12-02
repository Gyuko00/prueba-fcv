import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { Alerta } from '../../shared/alerta/alerta';
import { BadgeEstado } from '../../shared/badge-estado/badge-estado';
import { interpretarConsulta } from './consulta';
import { FormulasApiService } from './data-access/formulas-api.service';
import { FormulaResumen } from './data-access/formulas.models';

const TAMANO_PAGINA = 50;

@Component({
  selector: 'app-dispensacion-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Alerta, BadgeEstado],
  templateUrl: './dispensacion.page.html',
  styleUrl: './dispensacion.page.css',
})
export class DispensacionPage {
  private readonly api = inject(FormulasApiService);
  private readonly router = inject(Router);

  protected readonly form = new FormGroup({
    consulta: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly errorConsulta = signal<string | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  /** null = todavía no se ha buscado por documento. */
  protected readonly resultados = signal<FormulaResumen[] | null>(null);
  protected readonly total = signal(0);
  protected readonly documentoBuscado = signal('');

  protected buscar(): void {
    this.error.set(null);
    this.resultados.set(null);
    const texto = this.form.controls.consulta.value;

    if (texto.trim() === '') {
      this.errorConsulta.set('Escriba un número de fórmula o un documento.');
      return;
    }
    const consulta = interpretarConsulta(texto);
    if (!consulta) {
      this.errorConsulta.set('Use el formato F-21755 para una fórmula, o de 5 a 15 dígitos para un documento.');
      return;
    }
    this.errorConsulta.set(null);

    if (consulta.tipo === 'formula') {
      void this.router.navigate(['/dispensacion', consulta.numero]);
      return;
    }

    this.cargando.set(true);
    this.documentoBuscado.set(consulta.documento);
    this.api.buscar({ documento: consulta.documento, size: TAMANO_PAGINA }).subscribe({
      next: (pagina) => {
        this.resultados.set(pagina.content);
        this.total.set(pagina.page.totalElements);
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.error.set(e);
        this.cargando.set(false);
      },
    });
  }
}
