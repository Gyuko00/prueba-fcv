import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

let contador = 0;

/**
 * Diálogo modal de confirmación sin librerías: role="dialog", aria-modal,
 * foco inicial en "Cancelar", foco atrapado, Escape cancela y el foco vuelve al origen.
 * No se cierra al hacer clic fuera: es una confirmación de una acción con efecto.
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
          <div class="acciones">
            <button #cancelar type="button" class="secundario" (click)="cancelado.emit()">Cancelar</button>
            <button #confirmar type="button" class="boton" (click)="confirmado.emit()">
              {{ textoConfirmar() }}
            </button>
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
    p {
      margin: 0.75rem 0 1.5rem;
      font-size: 1.0625rem;
    }
    .acciones {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 0.75rem;
    }
    .secundario {
      min-height: 44px;
      padding: 0 1.25rem;
      border: 1px solid var(--marca);
      border-radius: var(--radio);
      background: var(--panel);
      color: var(--marca);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
  `,
})
export class DialogoConfirmacion {
  readonly abierto = input.required<boolean>();
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input('Confirmar');

  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  protected readonly idTitulo = `dlg-titulo-${++contador}`;
  protected readonly idMensaje = `dlg-mensaje-${contador}`;

  private readonly botonCancelar = viewChild<ElementRef<HTMLButtonElement>>('cancelar');
  private readonly botonConfirmar = viewChild<ElementRef<HTMLButtonElement>>('confirmar');
  private origen: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const abierto = this.abierto();
      const cancelar = this.botonCancelar();
      if (abierto) {
        this.origen ??= document.activeElement as HTMLElement | null;
        cancelar?.nativeElement.focus();
      } else if (this.origen) {
        this.origen.focus();
        this.origen = null;
      }
    });
  }

  protected teclado(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      this.cancelado.emit();
      return;
    }
    if (evento.key !== 'Tab') return;
    const primero = this.botonCancelar()?.nativeElement;
    const ultimo = this.botonConfirmar()?.nativeElement;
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
