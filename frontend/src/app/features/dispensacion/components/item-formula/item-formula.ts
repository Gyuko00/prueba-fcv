import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiError } from '../../../../core/http/api-error';
import { Alerta } from '../../../../shared/alerta/alerta';
import { BadgeEstado, VarianteBadge } from '../../../../shared/badge-estado/badge-estado';
import { DialogoConfirmacion } from '../../../../shared/dialogo-confirmacion/dialogo-confirmacion';
import { FormulasApiService } from '../../data-access/formulas-api.service';
import { EntregaResponse, ItemFormula, LoteResponse } from '../../data-access/formulas.models';

interface Solicitud {
  loteId: number;
  cantidad: number;
  mensaje: string;
}

@Component({
  selector: 'app-item-formula',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, DatePipe, Alerta, BadgeEstado, DialogoConfirmacion],
  templateUrl: './item-formula.html',
  styleUrl: './item-formula.css',
})
export class ItemFormulaComponent {
  private readonly api = inject(FormulasApiService);

  readonly numero = input.required<string>();
  readonly item = input.required<ItemFormula>();
  /** La fórmula está ACTIVA. */
  readonly entregable = input(true);
  /** El rol puede registrar entregas (AUXILIAR, REGENTE). */
  readonly puedeEntregar = input(false);

  /** Se emite tras intentar una entrega (éxito o error) para que la página recargue. */
  readonly procesada = output<void>();

  protected readonly form = new FormGroup({
    lote: new FormControl<number | null>(null, Validators.required),
    cantidad: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
      (c) => this.validarEntero(c),
      (c) => this.validarMaximo(c),
    ]),
  });

  private readonly loteId = toSignal(this.form.controls.lote.valueChanges, { initialValue: null });
  private readonly eventos = toSignal(this.form.events);

  protected readonly enviando = signal(false);
  protected readonly solicitud = signal<Solicitud | null>(null);
  protected readonly exito = signal<EntregaResponse | null>(null);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly loteElegido = computed(() => this.item().lotes.find((l) => l.id === this.loteId()) ?? null);
  protected readonly maximo = computed(() => {
    const pendiente = this.item().cantidadPendiente;
    const lote = this.loteElegido();
    return lote ? Math.min(pendiente, lote.existencias) : pendiente;
  });
  protected readonly motivoMaximo = computed(() => {
    const lote = this.loteElegido();
    return lote && lote.existencias < this.item().cantidadPendiente
      ? 'son las existencias del lote'
      : 'es lo pendiente';
  });
  protected readonly lotesDisponibles = computed(() => this.item().lotes.filter((l) => this.disponible(l)).length);
  protected readonly porcentaje = computed(() => {
    const { cantidadEntregada, cantidadFormulada } = this.item();
    return cantidadFormulada > 0 ? Math.min(100, (cantidadEntregada / cantidadFormulada) * 100) : 0;
  });
  protected readonly errorCantidad = computed(() => {
    this.eventos();
    const c = this.form.controls.cantidad;
    if (!(c.touched || c.dirty) || c.valid) return null;
    if (c.hasError('required')) return 'Ingrese la cantidad a entregar.';
    if (c.hasError('min') || c.hasError('entero')) return 'Ingrese un número entero de 1 o más.';
    if (c.hasError('maximo')) return `Máximo ${this.maximo()}: ${this.motivoMaximo()}.`;
    return null;
  });

  constructor() {
    // El máximo depende del lote elegido y del pendiente: se revalida cuando cambian.
    effect(() => {
      this.maximo();
      this.form.controls.cantidad.updateValueAndValidity();
    });
  }

  protected disponible(lote: LoteResponse): boolean {
    return lote.estado === 'DISPONIBLE';
  }

  protected etiquetaLote(lote: LoteResponse): string {
    switch (lote.estado) {
      case 'DISPONIBLE':
        return 'Disponible';
      case 'PROXIMO_A_VENCER':
        return 'Próximo a vencer';
      case 'VENCIDO':
        return 'Vencido';
    }
  }

  protected varianteLote(lote: LoteResponse): VarianteBadge {
    return lote.estado === 'DISPONIBLE' ? 'exito' : lote.estado === 'VENCIDO' ? 'error' : 'advertencia';
  }

  /** Motivo visible por el que un lote no se puede elegir. */
  protected motivo(lote: LoteResponse): string {
    if (lote.estado === 'VENCIDO') return 'Lote vencido. No se puede entregar.';
    const dias = lote.diasParaVencer;
    return `Vence en ${dias} ${dias === 1 ? 'día' : 'días'}. No se puede entregar por vigencia insuficiente.`;
  }

  protected solicitar(): void {
    this.form.markAllAsTouched();
    const { lote, cantidad } = this.form.getRawValue();
    const elegido = this.loteElegido();
    if (this.form.invalid || lote === null || cantidad === null || !elegido || this.enviando()) return;
    this.solicitud.set({
      loteId: lote,
      cantidad,
      mensaje: `¿Entregar ${cantidad} ${this.item().medicamentoNombre} del lote ${elegido.codigo}?`,
    });
  }

  protected confirmar(): void {
    const s = this.solicitud();
    if (!s) return;
    this.solicitud.set(null);
    this.enviando.set(true);
    this.error.set(null);
    this.exito.set(null);

    this.api
      .registrarEntrega(this.numero(), { itemId: this.item().id, loteId: s.loteId, cantidad: s.cantidad })
      .subscribe({
        next: (entrega) => {
          this.enviando.set(false);
          this.exito.set(entrega);
          this.form.reset();
          this.procesada.emit();
        },
        error: (e: ApiError) => {
          this.enviando.set(false);
          this.error.set(e);
          // El backend es la fuente de verdad: tras un rechazo se refresca el estado.
          this.procesada.emit();
        },
      });
  }

  private validarEntero(c: AbstractControl): ValidationErrors | null {
    return c.value === null || Number.isInteger(c.value) ? null : { entero: true };
  }

  private validarMaximo(c: AbstractControl): ValidationErrors | null {
    // Se ejecuta al construir el control, antes de que existan los inputs: valor nulo = sin comprobar.
    if (c.value === null) return null;
    const maximo = this.maximo();
    return c.value > maximo ? { maximo: { maximo, actual: c.value } } : null;
  }
}
