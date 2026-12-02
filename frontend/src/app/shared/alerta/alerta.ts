import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type VarianteAlerta = 'error' | 'advertencia' | 'exito' | 'info';

const ICONOS: Record<VarianteAlerta, string> = {
  error: '✕',
  advertencia: '!',
  exito: '✓',
  info: 'i',
};

@Component({
  selector: 'app-alerta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alerta" [class]="'alerta alerta--' + variante()" [attr.role]="rol()">
      <span class="icono" aria-hidden="true">{{ icono() }}</span>
      <div class="cuerpo">
        @if (titulo()) {
          <p class="titulo">{{ titulo() }}</p>
        }
        <div class="detalle"><ng-content /></div>
        @if (codigo()) {
          <p class="codigo">Código: <code>{{ codigo() }}</code></p>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .alerta {
      display: flex;
      gap: 0.75rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--color);
      border-left-width: 6px;
      border-radius: var(--radio);
      background: var(--fondo);
      color: var(--color);
    }
    .alerta--error {
      --color: var(--error);
      --fondo: var(--error-fondo);
    }
    .alerta--advertencia {
      --color: var(--advertencia);
      --fondo: var(--advertencia-fondo);
    }
    .alerta--exito {
      --color: var(--exito);
      --fondo: var(--exito-fondo);
    }
    .alerta--info {
      --color: var(--info);
      --fondo: var(--info-fondo);
    }
    .icono {
      flex: none;
      display: grid;
      place-items: center;
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 50%;
      background: var(--color);
      color: #fff;
      font-weight: 700;
      font-size: 0.875rem;
    }
    .cuerpo {
      min-width: 0;
    }
    .titulo {
      margin: 0;
      font-weight: 650;
    }
    .detalle {
      color: var(--tinta);
      overflow-wrap: anywhere;
    }
    .detalle:empty {
      display: none;
    }
    .codigo {
      margin: 0.25rem 0 0;
      font-size: 0.8125rem;
      color: var(--tinta-suave);
    }
  `,
})
export class Alerta {
  readonly variante = input<VarianteAlerta>('info');
  readonly titulo = input<string>();
  readonly codigo = input<string>();

  protected readonly icono = computed(() => ICONOS[this.variante()]);
  protected readonly rol = computed(() => (this.variante() === 'error' ? 'alert' : 'status'));
}
