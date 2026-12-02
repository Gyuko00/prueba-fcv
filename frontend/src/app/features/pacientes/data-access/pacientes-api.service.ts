import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedModel } from '../../../core/http/paged-model';
import { FiltroPacientes, PacienteRequest, PacienteResponse, PrincipioActivo } from './pacientes.models';

@Injectable({ providedIn: 'root' })
export class PacientesApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/pacientes`;

  listar(filtros: FiltroPacientes = {}): Observable<PagedModel<PacienteResponse>> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return this.http.get<PagedModel<PacienteResponse>>(this.base, { params });
  }

  obtener(id: number): Observable<PacienteResponse> {
    return this.http.get<PacienteResponse>(`${this.base}/${id}`);
  }

  crear(paciente: PacienteRequest): Observable<PacienteResponse> {
    return this.http.post<PacienteResponse>(this.base, paciente);
  }

  actualizar(id: number, paciente: PacienteRequest): Observable<PacienteResponse> {
    return this.http.put<PacienteResponse>(`${this.base}/${id}`, paciente);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  /** Autocompletar de principios activos (acepta lista simple o paginada). */
  principiosActivos(q: string): Observable<PrincipioActivo[]> {
    const params = new HttpParams().set('q', q);
    return this.http
      .get<PrincipioActivo[] | PagedModel<PrincipioActivo>>(`${environment.apiUrl}/principios-activos`, { params })
      .pipe(map((r) => (Array.isArray(r) ? r : r.content)));
  }
}
