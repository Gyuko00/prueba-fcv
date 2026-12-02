import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type VarianteBadge = 'neutro' | 'exito' | 'advertencia' | 'error' | 'info';

@Component({
  selector: 'app-badge-estado',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge badge--' + variante()">{{ texto() }}</span>`,
  styles: `
    .badge {
      display: inline-block;
      padding: 0.125rem 0.625rem;
      border: 1px solid var(--color);
      border-radius: 999px;
      background: var(--fondo);
      color: var(--color);
      font-size: 0.8125rem;
      font-weight: 650;
      line-height: 1.5;
      white-space: nowrap;
    }
    .badge--neutro {
      --color: var(--tinta-suave);
      --fondo: #eceff1;
    }
    .badge--exito {
      --color: var(--exito);
      --fondo: var(--exito-fondo);
    }
    .badge--advertencia {
      --color: var(--advertencia);
      --fondo: var(--advertencia-fondo);
    }
    .badge--error {
      --color: var(--error);
      --fondo: var(--error-fondo);
    }
    .badge--info {
      --color: var(--info);
      --fondo: var(--info-fondo);
    }
  `,
})
export class BadgeEstado {
  readonly texto = input.required<string>();
  readonly variante = input<VarianteBadge>('neutro');
}
