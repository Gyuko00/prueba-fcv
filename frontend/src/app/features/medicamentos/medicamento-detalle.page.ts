import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { Alerta } from '../../shared/alerta/alerta';
import { BadgeEstado, VarianteBadge } from '../../shared/badge-estado/badge-estado';
import { DialogoConfirmacion } from '../../shared/dialogo-confirmacion/dialogo-confirmacion';
import { aplicarErroresServidor, textoError } from '../../shared/util/errores-formulario';
import { MedicamentosApi } from './data-access/medicamentos-api.service';
import { LoteResponse, MedicamentoResponse } from './data-access/medicamentos.models';
import { MENSAJES_LOTE, crearFormularioLote } from './lote-form';

@Component({
  selector: 'app-medicamento-detalle-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Alerta, BadgeEstado, DialogoConfirmacion],
  templateUrl: './medicamento-detalle.page.html',
  styleUrl: './medicamento-detalle.page.css',
})
export class MedicamentoDetallePage {
  private readonly api = inject(MedicamentosApi);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly medicamento = signal<MedicamentoResponse | null>(null);
  protected readonly lotes = signal<LoteResponse[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly form = crearFormularioLote();
  protected readonly creando = signal(false);
  protected readonly errorCrear = signal<ApiError | null>(null);
  protected readonly erroresSueltos = signal<string[]>([]);
  protected readonly mensaje = signal<string | null>(null);

  protected readonly editandoId = signal<number | null>(null);
  protected readonly fechaEdicion = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly errorEdicion = signal<ApiError | null>(null);

  protected readonly porEliminar = signal<LoteResponse | null>(null);
  protected readonly errorEliminar = signal<ApiError | null>(null);

  constructor() {
    this.api.obtener(this.id).subscribe({
      next: (m) => {
        this.medicamento.set(m);
        this.cargarLotes();
      },
      error: (e: ApiError) => {
        this.error.set(e);
        this.cargando.set(false);
      },
    });
  }

  protected errorCampo(campo: 'codigo' | 'fechaVencimiento' | 'existencias'): string | null {
    return textoError(this.form.controls[campo], MENSAJES_LOTE[campo]);
  }

  protected mayusculas(): void {
    const c = this.form.controls.codigo;
    const mayus = c.value.toUpperCase();
    if (mayus !== c.value) c.setValue(mayus);
  }

  protected etiquetaEstado(l: LoteResponse): string {
    const dias = Math.abs(l.diasParaVencer);
    const unidad = dias === 1 ? 'día' : 'días';
    switch (l.estado) {
      case 'DISPONIBLE':
        return `Disponible (${dias} ${unidad})`;
      case 'PROXIMO_A_VENCER':
        return `Próximo a vencer (${dias} ${unidad})`;
      case 'VENCIDO':
        return 'Vencido';
    }
  }

  protected variante(l: LoteResponse): VarianteBadge {
    return l.estado === 'DISPONIBLE' ? 'exito' : l.estado === 'VENCIDO' ? 'error' : 'advertencia';
  }

  protected cargarLotes(): void {
    this.api.lotes(this.id).subscribe({
      next: (p) => {
        this.lotes.set(p.content);
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.error.set(e);
        this.cargando.set(false);
      },
    });
  }

  protected crearLote(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.creando()) return;
    const v = this.form.getRawValue();
    this.creando.set(true);
    this.errorCrear.set(null);
    this.erroresSueltos.set([]);
    this.mensaje.set(null);

    this.api
      .crearLote({ codigo: v.codigo, medicamentoId: this.id, fechaVencimiento: v.fechaVencimiento, existencias: v.existencias! })
      .subscribe({
        next: (l) => {
          this.creando.set(false);
          this.form.reset();
          this.mensaje.set(`Lote ${l.codigo} creado.`);
          this.cargarLotes();
        },
        error: (e: ApiError) => {
          this.creando.set(false);
          this.errorCrear.set(e);
          this.erroresSueltos.set(aplicarErroresServidor(e.errores, { ...this.form.controls }));
        },
      });
  }

  protected editar(l: LoteResponse): void {
    this.editandoId.set(l.id);
    this.fechaEdicion.setValue(l.fechaVencimiento);
    this.errorEdicion.set(null);
  }

  protected guardarEdicion(): void {
    const id = this.editandoId();
    if (id === null || this.fechaEdicion.invalid) {
      this.fechaEdicion.markAsTouched();
      return;
    }
    this.errorEdicion.set(null);
    this.mensaje.set(null);
    this.api.actualizarLote(id, { fechaVencimiento: this.fechaEdicion.value }).subscribe({
      next: (l) => {
        this.editandoId.set(null);
        this.mensaje.set(`Vencimiento del lote ${l.codigo} actualizado.`);
        this.cargarLotes();
      },
      error: (e: ApiError) => this.errorEdicion.set(e),
    });
  }

  protected eliminar(): void {
    const lote = this.porEliminar();
    if (!lote) return;
    this.porEliminar.set(null);
    this.errorEliminar.set(null);
    this.mensaje.set(null);
    this.api.eliminarLote(lote.id).subscribe({
      next: () => {
        this.mensaje.set(`Lote ${lote.codigo} eliminado.`);
        this.cargarLotes();
      },
      error: (e: ApiError) => this.errorEliminar.set(e),
    });
  }
}
