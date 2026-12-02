import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { Alerta } from '../../shared/alerta/alerta';
import { Autocompletar, OpcionAutocompletar } from '../../shared/autocompletar/autocompletar';
import { aplicarErroresServidor, textoError } from '../../shared/util/errores-formulario';
import { MedicamentosApi } from './data-access/medicamentos-api.service';
import { MENSAJES_MEDICAMENTO, crearFormularioMedicamento } from './medicamento-form';

@Component({
  selector: 'app-medicamento-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Alerta, Autocompletar],
  templateUrl: './medicamento-form.page.html',
  styleUrl: './medicamento-form.page.css',
})
export class MedicamentoFormPage {
  private readonly api = inject(MedicamentosApi);
  private readonly router = inject(Router);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;

  protected readonly form = crearFormularioMedicamento();
  protected readonly edicion = this.id !== null;
  protected readonly cargando = signal(this.edicion);
  protected readonly enviando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly erroresSueltos = signal<string[]>([]);
  protected readonly sugerencias = signal<OpcionAutocompletar[]>([]);
  protected readonly buscando = signal(false);
  protected readonly principioInicial = signal('');

  constructor() {
    if (this.id !== null) {
      this.api.obtener(this.id).subscribe({
        next: (m) => {
          this.form.setValue({ nombre: m.nombre, principioActivo: m.principioActivo.nombre });
          this.principioInicial.set(m.principioActivo.nombre);
          this.cargando.set(false);
        },
        error: (e: ApiError) => {
          this.error.set(e);
          this.cargando.set(false);
        },
      });
    }
  }

  protected errorNombre = () => textoError(this.form.controls.nombre, MENSAJES_MEDICAMENTO.nombre);
  protected errorPrincipio = () => textoError(this.form.controls.principioActivo, MENSAJES_MEDICAMENTO.principioActivo);

  protected buscarPrincipios(q: string): void {
    if (q.length < 2) {
      this.sugerencias.set([]);
      return;
    }
    this.buscando.set(true);
    this.api.principiosActivos(q).subscribe({
      next: (lista) => {
        this.sugerencias.set(lista.map((p) => ({ clave: p.id, texto: p.nombre })));
        this.buscando.set(false);
      },
      error: () => this.buscando.set(false),
    });
  }

  protected escribirPrincipio(texto: string): void {
    const control = this.form.controls.principioActivo;
    control.setValue(texto);
    control.markAsDirty();
  }

  protected guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) return;
    const v = this.form.getRawValue();
    const solicitud = { nombre: v.nombre.trim(), principioActivo: v.principioActivo.trim() };

    this.enviando.set(true);
    this.error.set(null);
    this.erroresSueltos.set([]);
    const peticion = this.id !== null ? this.api.actualizar(this.id, solicitud) : this.api.crear(solicitud);
    peticion.subscribe({
      next: () =>
        void this.router.navigate(['/medicamentos'], {
          state: { mensaje: this.edicion ? 'Medicamento actualizado.' : 'Medicamento creado.' },
        }),
      error: (e: ApiError) => {
        this.enviando.set(false);
        this.error.set(e);
        this.erroresSueltos.set(aplicarErroresServidor(e.errores, { ...this.form.controls }));
      },
    });
  }
}
