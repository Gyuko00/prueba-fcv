import { ChangeDetectionStrategy, Component, computed, input, model, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

export interface OpcionAutocompletar {
  clave: string | number;
  texto: string;
  detalle?: string;
}

/**
 * Combobox accesible (patrón ARIA 1.2 con lista) sin librerías. No hace peticiones:
 * emite `consultar` (con debounce) y el padre entrega las `opciones`.
 */
@Component({
  selector: 'app-autocompletar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="id()">{{ etiqueta() }}</label>
    <div class="caja">
      <input
        [id]="id()"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-autocomplete="list"
        [value]="texto()"
        [placeholder]="placeholder()"
        [attr.aria-expanded]="abierta() && lista().length > 0"
        [attr.aria-controls]="id() + '-lista'"
        [attr.aria-activedescendant]="activo() >= 0 ? id() + '-op-' + activo() : null"
        [attr.aria-invalid]="invalido() ? true : null"
        [attr.aria-describedby]="describedBy()"
        (input)="escribir($event)"
        (keydown)="teclado($event)"
        (focus)="abierta.set(true)"
        (blur)="cerrar()"
      />
      @if (abierta() && lista().length > 0) {
        <ul role="listbox" [id]="id() + '-lista'" [attr.aria-label]="etiqueta()">
          @for (o of lista(); track $index; let i = $index) {
            <li
              role="option"
              [id]="id() + '-op-' + i"
              [attr.aria-selected]="i === activo()"
              [class.activa]="i === activo()"
              (mousedown)="$event.preventDefault(); elegir(o)"
            >
              {{ o.texto }}
              @if (o.detalle) {
                <small>{{ o.detalle }}</small>
              }
            </li>
          }
        </ul>
      }
    </div>
    <p class="estado" role="status">
      @if (cargando()) {
        Buscando…
      } @else if (abierta() && lista().length === 0 && mensajeVacio()) {
        {{ mensajeVacio() }}
      }
    </p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.375rem;
    }
    label {
      font-weight: 650;
    }
    .caja {
      position: relative;
    }
    input {
      width: 100%;
      min-height: 44px;
      padding: 0 0.75rem;
      border: 1px solid #7a8d95;
      border-radius: var(--radio);
      background: var(--panel);
      color: var(--tinta);
      font: inherit;
    }
    input[aria-invalid='true'] {
      border: 2px solid var(--error);
    }
    ul {
      position: absolute;
      z-index: 20;
      inset: calc(100% + 2px) 0 auto;
      max-height: 14rem;
      margin: 0;
      padding: 0.25rem;
      overflow-y: auto;
      list-style: none;
      border: 1px solid var(--borde);
      border-radius: var(--radio);
      background: var(--panel);
      box-shadow: 0 6px 16px rgb(0 0 0 / 0.15);
    }
    li {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.5rem 0.625rem;
      border-radius: 4px;
      cursor: pointer;
    }
    li.activa,
    li:hover {
      background: var(--marca-clara);
    }
    small {
      color: var(--tinta-suave);
    }
    .estado {
      min-height: 1.25rem;
      margin: 0;
      font-size: 0.875rem;
      color: var(--tinta-suave);
    }
  `,
})
export class Autocompletar {
  readonly id = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly opciones = input<OpcionAutocompletar[]>([]);
  /** Permite escribir un valor que no está en la lista. */
  readonly permitirLibre = input(false);
  /** Modo "chips": vacía el campo al elegir. */
  readonly limpiarAlElegir = input(false);
  readonly placeholder = input('');
  readonly cargando = input(false);
  readonly invalido = input(false);
  readonly describedBy = input<string | null>(null);
  readonly mensajeVacio = input<string | null>(null);
  readonly texto = model('');

  /** Texto buscado, con debounce. */
  readonly consultar = output<string>();
  readonly elegido = output<OpcionAutocompletar>();

  protected readonly abierta = signal(false);
  protected readonly activo = signal(-1);
  private readonly escritura = new Subject<string>();

  protected readonly lista = computed<OpcionAutocompletar[]>(() => {
    const t = this.texto().trim();
    const base = this.opciones();
    const hayExacta = base.some((o) => o.texto.toLowerCase() === t.toLowerCase());
    return this.permitirLibre() && t !== '' && !hayExacta
      ? [...base, { clave: t, texto: t, detalle: 'Agregar como nuevo' }]
      : base;
  });

  constructor() {
    this.escritura.pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed()).subscribe((q) => this.consultar.emit(q));
  }

  protected escribir(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.texto.set(valor);
    this.abierta.set(true);
    this.activo.set(-1);
    this.escritura.next(valor.trim());
  }

  protected elegir(opcion: OpcionAutocompletar): void {
    this.elegido.emit(opcion);
    this.texto.set(this.limpiarAlElegir() ? '' : opcion.texto);
    this.abierta.set(false);
    this.activo.set(-1);
  }

  protected cerrar(): void {
    this.abierta.set(false);
    this.activo.set(-1);
  }

  protected teclado(e: KeyboardEvent): void {
    const total = this.lista().length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.abierta.set(true);
        this.activo.set(Math.min(this.activo() + 1, total - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.activo.set(Math.max(this.activo() - 1, 0));
        break;
      case 'Escape':
        this.cerrar();
        break;
      case 'Enter': {
        const activa = this.lista()[this.activo()];
        const libre = this.texto().trim();
        if (this.abierta() && activa) {
          e.preventDefault();
          this.elegir(activa);
        } else if (this.limpiarAlElegir() && libre !== '') {
          e.preventDefault();
          this.elegir({ clave: libre, texto: libre });
        }
        break;
      }
    }
  }
}
