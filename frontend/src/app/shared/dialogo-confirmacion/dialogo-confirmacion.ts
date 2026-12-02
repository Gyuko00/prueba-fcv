import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

let contador = 0;

/**
 * Diálogo modal de confirmación sin librerías: role="dialog", aria-modal,
 * foco inicial en el primer control, foco atrapado, Escape cancela y el foco vuelve al origen.
 * No se cierra al hacer clic fuera: es una confirmación de una acción con efecto.
 * Si se indica `etiquetaMotivo`, pide además un motivo obligatorio (entre `motivoMin` y `motivoMax`)
 * y lo entrega en `confirmado`; sin motivo emite una cadena vacía.
 */
@Component({
  selector: 'app-dialogo-confirmacion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (abierto()) {
      <div class="fondo" (keydown)="teclado($event)">
        <div
          class="dialogo"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="idTitulo"
          [attr.aria-describedby]="idMensaje"
        >
          <h2 [id]="idTitulo">{{ titulo() }}</h2>
          <p [id]="idMensaje">{{ mensaje() }}</p>
          @if (etiquetaMotivo(); as etiqueta) {
            <div class="campo">
              <label [for]="idMotivo">{{ etiqueta }}</label>
              <textarea
                #campoMotivo
                [id]="idMotivo"
                rows="3"
                [value]="motivo()"
                [attr.maxlength]="motivoMax()"
                [attr.aria-invalid]="errorMotivo() ? true : null"
                [attr.aria-describedby]="idMotivo + '-ayuda'"
                (input)="escribir($event)"
              ></textarea>
              <p class="ayuda" [class.ayuda--error]="errorMotivo()" [id]="idMotivo + '-ayuda'">
                {{ errorMotivo() ?? 'Entre ' + motivoMin() + ' y ' + motivoMax() + ' caracteres.' }}
              </p>
            </div>
          }
          <div class="acciones">
            <button #cancelar type="button" class="boton-secundario" (click)="cancelado.emit()">Cancelar</button>
            <button #confirmar type="button" class="boton" (click)="aceptar()">{{ textoConfirmar() }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .fondo {
      position: fixed;
      inset: 0;
      z-index: 100;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgb(20 35 43 / 0.6);
    }
    .dialogo {
      width: min(100%, 28rem);
      padding: 1.5rem;
      border-radius: var(--radio);
      background: var(--panel);
      box-shadow: 0 12px 32px rgb(0 0 0 / 0.3);
    }
    h2 {
      font-size: 1.25rem;
    }
    .dialogo > p {
      margin: 0.75rem 0 1.25rem;
      font-size: 1.0625rem;
    }
    .campo {
      display: grid;
      gap: 0.375rem;
      margin-bottom: 1.25rem;
    }
    label {
      font-weight: 650;
    }
    textarea {
      padding: 0.5rem 0.75rem;
      border: 1px solid #7a8d95;
      border-radius: var(--radio);
      font: inherit;
      resize: vertical;
    }
    textarea[aria-invalid='true'] {
      border: 2px solid var(--error);
    }
    .ayuda {
      margin: 0;
      font-size: 0.875rem;
      color: var(--tinta-suave);
    }
    .ayuda--error {
      color: var(--error);
      font-weight: 650;
    }
    .acciones {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.75rem;
    }
  `,
})
export class DialogoConfirmacion {
  readonly abierto = input.required<boolean>();
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input('Confirmar');
  readonly etiquetaMotivo = input<string | null>(null);
  readonly motivoMin = input(5);
  readonly motivoMax = input(300);

  readonly confirmado = output<string>();
  readonly cancelado = output<void>();

  protected readonly idTitulo = `dlg-titulo-${++contador}`;
  protected readonly idMensaje = `dlg-mensaje-${contador}`;
  protected readonly idMotivo = `dlg-motivo-${contador}`;

  protected readonly motivo = signal('');
  private readonly intentado = signal(false);
  protected readonly errorMotivo = computed(() => {
    if (!this.intentado()) return null;
    const largo = this.motivo().trim().length;
    return largo < this.motivoMin() || largo > this.motivoMax()
      ? `El motivo debe tener entre ${this.motivoMin()} y ${this.motivoMax()} caracteres.`
      : null;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly botonCancelar = viewChild<ElementRef<HTMLButtonElement>>('cancelar');
  private readonly campoMotivo = viewChild<ElementRef<HTMLTextAreaElement>>('campoMotivo');
  private origen: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      const primero = this.campoMotivo() ?? this.botonCancelar();
      if (abierto) {
        this.origen ??= document.activeElement as HTMLElement | null;
        primero?.nativeElement.focus();
      } else {
        this.motivo.set('');
        this.intentado.set(false);
        if (this.origen) {
          this.origen.focus();
          this.origen = null;
        }
      }
    });
  }

  protected escribir(evento: Event): void {
    this.motivo.set((evento.target as HTMLTextAreaElement).value);
  }

  protected aceptar(): void {
    if (this.etiquetaMotivo()) {
      this.intentado.set(true);
      if (this.errorMotivo()) {
        this.campoMotivo()?.nativeElement.focus();
        return;
      }
    }
    this.confirmado.emit(this.motivo().trim());
  }

  protected teclado(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      this.cancelado.emit();
      return;
    }
    if (evento.key !== 'Tab') return;
    const enfocables = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('textarea, button'));
    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];
    if (!primero || !ultimo) return;
    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }
}
