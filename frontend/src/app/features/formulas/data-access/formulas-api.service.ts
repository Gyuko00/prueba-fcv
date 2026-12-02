import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedModel } from '../../../core/http/paged-model';
import {
  FiltroFormulas,
  FormulaCreada,
  FormulaRequest,
  FormulaResumen,
  MedicamentoOpcion,
  PacienteBusqueda,
} from './formulas.models';

@Injectable({ providedIn: 'root' })
export class FormulasApi {
  private readonly http = inject(HttpClient);

  listar(filtros: FiltroFormulas = {}): Observable<PagedModel<FormulaResumen>> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return this.http.get<PagedModel<FormulaResumen>>(`${environment.apiUrl}/formulas`, { params });
  }

  crear(solicitud: FormulaRequest): Observable<FormulaCreada> {
    return this.http.post<FormulaCreada>(`${environment.apiUrl}/formulas`, solicitud);
  }

  /** `q` busca por documento exacto o nombre parcial: se filtra el documento exacto. */
  buscarPaciente(documento: string): Observable<PacienteBusqueda | null> {
    const params = new HttpParams().set('q', documento).set('size', 5);
    return this.http
      .get<PagedModel<PacienteBusqueda>>(`${environment.apiUrl}/pacientes`, { params })
      .pipe(map((p) => p.content.find((x) => x.documento === documento) ?? null));
  }

  buscarMedicamentos(q: string): Observable<MedicamentoOpcion[]> {
    const params = new HttpParams().set('q', q).set('size', 10);
    return this.http
      .get<PagedModel<MedicamentoOpcion>>(`${environment.apiUrl}/medicamentos`, { params })
      .pipe(map((p) => p.content));
  }
}
