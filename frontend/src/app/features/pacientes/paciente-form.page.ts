import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiError } from '../../core/http/api-error';
import { Alerta } from '../../shared/alerta/alerta';
import { Autocompletar, OpcionAutocompletar } from '../../shared/autocompletar/autocompletar';
import { aplicarErroresServidor, textoError } from '../../shared/util/errores-formulario';
import { PacientesApi } from './data-access/pacientes-api.service';
import { MENSAJES_DOCUMENTO, MENSAJES_NOMBRE, crearFormularioPaciente } from './paciente-form';

@Component({
  selector: 'app-paciente-form-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, Alerta, Autocompletar],
  templateUrl: './paciente-form.page.html',
  styleUrl: './paciente-form.page.css',
})
export class PacienteFormPage {
  private readonly api = inject(PacientesApi);
  private readonly router = inject(Router);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id')) || null;

  protected readonly form = crearFormularioPaciente();
  protected readonly edicion = this.id !== null;
  protected readonly cargando = signal(this.edicion);
  protected readonly enviando = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly erroresSueltos = signal<string[]>([]);
  protected readonly sugerencias = signal<OpcionAutocompletar[]>([]);
  protected readonly buscando = signal(false);

  constructor() {
    if (this.id !== null) {
      this.api.obtener(this.id).subscribe({
        next: (p) => {
          this.form.setValue({ documento: p.documento, nombre: p.nombre, alergias: p.alergias.map((a) => a.nombre) });
          this.cargando.set(false);
        },
        error: (e: ApiError) => {
          this.error.set(e);
          this.cargando.set(false);
        },
      });
    }
  }

  protected errorDocumento = () => textoError(this.form.controls.documento, MENSAJES_DOCUMENTO);
  protected errorNombre = () => textoError(this.form.controls.nombre, MENSAJES_NOMBRE);
  protected errorAlergias = () => textoError(this.form.controls.alergias, {});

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

  protected agregarAlergia(opcion: OpcionAutocompletar): void {
    const control = this.form.controls.alergias;
    const nueva = opcion.texto.trim();
    if (nueva === '' || control.value.some((a) => a.toLowerCase() === nueva.toLowerCase())) return;
    control.setValue([...control.value, nueva]);
    control.markAsDirty();
  }

  protected quitarAlergia(nombre: string): void {
    const control = this.form.controls.alergias;
    control.setValue(control.value.filter((a) => a !== nombre));
    control.markAsDirty();
  }

  protected guardar(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.enviando()) return;
    const v = this.form.getRawValue();
    const solicitud = { documento: v.documento.trim(), nombre: v.nombre.trim(), alergias: v.alergias };

    this.enviando.set(true);
    this.error.set(null);
    this.erroresSueltos.set([]);
    const peticion = this.id !== null ? this.api.actualizar(this.id, solicitud) : this.api.crear(solicitud);
    peticion.subscribe({
      next: () =>
        void this.router.navigate(['/pacientes'], {
          state: { mensaje: this.edicion ? 'Paciente actualizado.' : 'Paciente creado.' },
        }),
      error: (e: ApiError) => {
        this.enviando.set(false);
        this.error.set(e);
        this.erroresSueltos.set(aplicarErroresServidor(e.errores, { ...this.form.controls }));
      },
    });
  }
}
