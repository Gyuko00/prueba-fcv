import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ApiError } from '../../../../core/http/api-error';
import { Alerta } from '../../../../shared/alerta/alerta';
import { BadgeEstado } from '../../../../shared/badge-estado/badge-estado';
import { ItemFormulaComponent } from '../../components/item-formula/item-formula';
import { FormulasApiService } from '../../data-access/formulas-api.service';
import { EntregaResponse, FormulaDetalle } from '../../data-access/formulas.models';

@Component({
  selector: 'app-formula-detalle-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Alerta, BadgeEstado, ItemFormulaComponent],
  templateUrl: './formula-detalle.page.html',
  styleUrl: './formula-detalle.page.css',
})
export class FormulaDetallePage {
  private readonly api = inject(FormulasApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  protected readonly numero = signal('');
  protected readonly detalle = signal<FormulaDetalle | null>(null);
  protected readonly entregas = signal<EntregaResponse[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly errorEntregas = signal<ApiError | null>(null);

  protected readonly puedeEntregar = computed(() => this.auth.tieneRol('AUXILIAR', 'REGENTE'));

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.numero.set(params.get('numero') ?? '');
      this.detalle.set(null);
      this.entregas.set([]);
      this.error.set(null);
      this.cargando.set(true);
      this.cargar();
    });
  }

  protected cargar(): void {
    const numero = this.numero();
    this.api.detalle(numero).subscribe({
      next: (d) => {
        if (numero !== this.numero()) return;
        this.detalle.set(d);
        this.error.set(null);
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        if (numero !== this.numero()) return;
        this.error.set(e);
        this.cargando.set(false);
      },
    });
    this.cargarEntregas();
  }

  /** Tras una entrega se refresca sin vaciar la pantalla, para conservar los mensajes de cada ítem. */
  protected refrescar(): void {
    this.cargar();
  }

  private cargarEntregas(): void {
    const numero = this.numero();
    this.api.entregas(numero).subscribe({
      next: (lista) => {
        if (numero !== this.numero()) return;
        this.entregas.set(lista);
        this.errorEntregas.set(null);
      },
      error: (e: ApiError) => {
        if (numero === this.numero()) this.errorEntregas.set(e);
      },
    });
  }
}
