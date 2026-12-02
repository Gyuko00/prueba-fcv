import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Rol = 'AUXILIAR' | 'REGENTE' | 'MEDICO';

export interface Sesion {
  token: string;
  /** Fecha ISO de expiración del token. */
  expiraEn: string;
  username: string;
  rol: Rol;
}

const CLAVE_SESION = 'farmacia.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _sesion = signal<Sesion | null>(this.restaurar());

  readonly sesion = this._sesion.asReadonly();
  readonly autenticado = computed(() => this._sesion() !== null);
  readonly rol = computed(() => this._sesion()?.rol ?? null);

  login(username: string, password: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${environment.apiUrl}/auth/login`, { username, password })
      .pipe(tap((sesion) => this.guardar(sesion)));
  }

  logout(): void {
    this._sesion.set(null);
    sessionStorage.removeItem(CLAVE_SESION);
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this._sesion()?.rol;
    return rol !== undefined && roles.includes(rol);
  }

  /** Comprueba la expiración en el momento de la llamada; si venció, cierra la sesión. */
  sesionVigente(): boolean {
    const sesion = this._sesion();
    if (sesion === null) return false;
    if (this.expirada(sesion)) {
      this.logout();
      return false;
    }
    return true;
  }

  private guardar(sesion: Sesion): void {
    this._sesion.set(sesion);
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  }

  private restaurar(): Sesion | null {
    try {
      const bruto = sessionStorage.getItem(CLAVE_SESION);
      if (!bruto) return null;
      const sesion = JSON.parse(bruto) as Sesion;
      if (!sesion?.token || this.expirada(sesion)) {
        sessionStorage.removeItem(CLAVE_SESION);
        return null;
      }
      return sesion;
    } catch {
      sessionStorage.removeItem(CLAVE_SESION);
      return null;
    }
  }

  private expirada(sesion: Sesion): boolean {
    const expira = Date.parse(sesion.expiraEn);
    return Number.isNaN(expira) || expira <= Date.now();
  }
}
