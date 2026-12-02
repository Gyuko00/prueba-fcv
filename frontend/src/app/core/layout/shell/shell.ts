import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService, Rol } from '../../auth/auth.service';

interface EnlaceNav {
  etiqueta: string;
  ruta: string;
  /** Sin roles = visible para todos. */
  roles?: Rol[];
}

const ENLACES: EnlaceNav[] = [
  { etiqueta: 'Dispensación', ruta: '/dispensacion' },
  { etiqueta: 'Fórmulas', ruta: '/formulas' },
  { etiqueta: 'Pacientes', ruta: '/pacientes', roles: ['REGENTE', 'MEDICO'] },
  { etiqueta: 'Medicamentos e inventario', ruta: '/medicamentos', roles: ['REGENTE'] },
];

const ETIQUETA_ROL: Record<Rol, string> = {
  AUXILIAR: 'Auxiliar de farmacia',
  REGENTE: 'Regente',
  MEDICO: 'Médico',
};

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly sesion = this.auth.sesion;
  protected readonly etiquetaRol = computed(() => {
    const rol = this.auth.rol();
    return rol ? ETIQUETA_ROL[rol] : '';
  });
  protected readonly enlaces = computed(() => {
    const rol = this.auth.rol();
    return ENLACES.filter((e) => !e.roles || (rol !== null && e.roles.includes(rol)));
  });

  protected salir(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
