import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { Alerta } from '../../shared/alerta/alerta';
import { Autocompletar, OpcionAutocompletar } from '../../shared/autocompletar/autocompletar';
import { aplicarErroresServidor, textoError } from '../../shared/util/errores-formulario';
import { FormulasApi } from './data-access/formulas-api.service';
import { MedicamentoOpcion, PacienteBusqueda } from './data-access/formulas.models';
import { ItemForm, MAX_ITEMS, crearFormularioFormula, crearItem } from './formula-form';

const SIN_OPCIONES: OpcionAutocompletar[] = [];

@Component({
  selector: 'app-formula-nueva-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Alerta, Autocompletar],
  templateUrl: './formula-nueva.page.html',
  styleUrl: './formula-nueva.page.css',
})
export class FormulaNuevaPage {
  private readonly api = inject(FormulasApi);
  private readonly router = inject(Router);

  protected readonly form = crearFormularioFormula();
  protected readonly items = this.form.controls.items;
  protected readonly maxItems = MAX_ITEMS;
  protected readonly sinOpciones = SIN_OPCIONES;
  private readonly cambios = toSignal(this.form.valueChanges);

  protected readonly paciente = signal<PacienteBusqueda | null>(null);
  protected readonly errorPaciente = signal<string | null>(null);
  protected readonly buscandoPaciente = signal(false);

  private medicamentos: MedicamentoOpcion[] = [];
  protected readonly opcionesBusqueda = signal<OpcionAutocompletar[]>([]);
  protected readonly filaActiva = signal(-1);
  protected readonly buscandoMedicamento = signal(false);
  protected readonly sinResultados = signal<string | null>(null);

  protected readonly enviando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly erroresSueltos = signal<string[]>([]);

  constructor() {
    this.form.controls.documento.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.paciente.set(null);
      this.errorPaciente.set(null);
    });
  }

  protected errorDocumento(): string | null {
    return textoError(this.form.controls.documento, {
      required: 'Ingrese el documento del paciente.',
      pattern: 'El documento tiene de 5 a 15 dígitos.',
    });
  }

  protected errorCantidad(g: FormGroup<ItemForm>): string | null {
    return textoError(g.controls.cantidad, {
      required: 'Ingrese la cantidad.',
      min: 'La cantidad mínima es 1.',
      max: 'La cantidad máxima es 10000.',
      entero: 'Ingrese un número entero.',
    });
  }

  protected errorMedicamento(g: FormGroup<ItemForm>): string | null {
    return textoError(g.controls.medicamento, { required: 'Elija un medicamento de la lista.' });
  }

  /** Aviso de UX: el bloqueo real lo aplica el backend al entregar. */
  protected advertencia(g: FormGroup<ItemForm>): string | null {
    this.cambios();
    const m = g.controls.medicamento.value;
    const p = this.paciente();
    if (!m || !p || !p.alergias.some((a) => a.id === m.principioActivo.id)) return null;
    return `El paciente tiene registrada alergia a ${m.principioActivo.nombre}. Puede formularse, pero la entrega quedará bloqueada.`;
  }

  protected repetidos(): string[] {
    this.cambios();
    return (this.form.errors?.['repetido'] as string[] | undefined) ?? [];
  }

  protected buscarPaciente(): void {
    const control = this.form.controls.documento;
    control.markAsTouched();
    if (control.invalid) return;
    const documento = control.value;
    this.buscandoPaciente.set(true);
    this.api.buscarPaciente(documento).subscribe({
      next: (p) => {
        if (documento !== control.value) return;
        this.buscandoPaciente.set(false);
        this.paciente.set(p);
        this.errorPaciente.set(p ? null : `No existe un paciente con el documento ${documento}. Debe registrarlo el regente.`);
      },
      error: (e: ApiError) => {
        this.buscandoPaciente.set(false);
        this.errorPaciente.set(e.detalle);
      },
    });
  }

  protected agregarItem(): void {
    if (this.items.length < MAX_ITEMS) this.items.push(crearItem());
  }

  protected quitarItem(indice: number): void {
    if (this.items.length > 1) this.items.removeAt(indice);
    this.filaActiva.set(-1);
  }

  protected consultarMedicamentos(fila: number, q: string): void {
    this.filaActiva.set(fila);
    this.sinResultados.set(null);
    if (q.length < 2) {
      this.medicamentos = [];
      this.opcionesBusqueda.set([]);
      return;
    }
    this.buscandoMedicamento.set(true);
    this.api.buscarMedicamentos(q).subscribe({
      next: (lista) => {
        this.medicamentos = lista;
        this.opcionesBusqueda.set(
          lista.map((m) => ({ clave: m.id, texto: m.nombre, detalle: m.principioActivo.nombre })),
        );
        this.sinResultados.set(lista.length === 0 ? 'No hay medicamentos que coincidan.' : null);
        this.buscandoMedicamento.set(false);
      },
      error: (e: ApiError) => {
        this.buscandoMedicamento.set(false);
        this.sinResultados.set(e.detalle);
      },
    });
  }

  protected elegirMedicamento(g: FormGroup<ItemForm>, opcion: OpcionAutocompletar): void {
    const medicamento = this.medicamentos.find((m) => m.id === opcion.clave) ?? null;
    g.controls.medicamento.setValue(medicamento);
    g.controls.medicamento.markAsTouched();
  }

  /** Si la persona vuelve a escribir, la selección anterior deja de valer. */
  protected editarMedicamento(g: FormGroup<ItemForm>, texto: string): void {
    const actual = g.controls.medicamento.value;
    if (actual && actual.nombre !== texto) g.controls.medicamento.setValue(null);
  }

  protected guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) return;
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.erroresSueltos.set([]);

    this.api
      .crear({
        documentoPaciente: v.documento,
        items: v.items.map((i) => ({ medicamentoId: i.medicamento!.id, cantidad: i.cantidad! })),
      })
      .subscribe({
        next: (r) => void this.router.navigate(['/dispensacion', r.numero], { state: { creada: true } }),
        error: (e: ApiError) => {
          this.enviando.set(false);
          this.error.set(e);
          this.erroresSueltos.set(aplicarErroresServidor(e.errores, { documentoPaciente: this.form.controls.documento }));
        },
      });
  }
}
