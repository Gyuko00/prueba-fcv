import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedModel } from '../../../core/http/paged-model';
import {
  FiltroMedicamentos,
  LoteRequest,
  LoteResponse,
  LoteUpdateRequest,
  MedicamentoRequest,
  MedicamentoResponse,
  PrincipioActivo,
} from './medicamentos.models';

@Injectable({ providedIn: 'root' })
export class MedicamentosApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/medicamentos`;
  private readonly baseLotes = `${environment.apiUrl}/lotes`;

  listar(filtros: FiltroMedicamentos = {}): Observable<PagedModel<MedicamentoResponse>> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return this.http.get<PagedModel<MedicamentoResponse>>(this.base, { params });
  }

  obtener(id: number): Observable<MedicamentoResponse> {
    return this.http.get<MedicamentoResponse>(`${this.base}/${id}`);
  }

  crear(medicamento: MedicamentoRequest): Observable<MedicamentoResponse> {
    return this.http.post<MedicamentoResponse>(this.base, medicamento);
  }

  actualizar(id: number, medicamento: MedicamentoRequest): Observable<MedicamentoResponse> {
    return this.http.put<MedicamentoResponse>(`${this.base}/${id}`, medicamento);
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

  lotes(medicamentoId: number): Observable<PagedModel<LoteResponse>> {
    const params = new HttpParams().set('medicamentoId', medicamentoId).set('size', 100);
    return this.http.get<PagedModel<LoteResponse>>(this.baseLotes, { params });
  }

  crearLote(lote: LoteRequest): Observable<LoteResponse> {
    return this.http.post<LoteResponse>(this.baseLotes, lote);
  }

  /** Solo se puede corregir el vencimiento. */
  actualizarLote(id: number, cambio: LoteUpdateRequest): Observable<LoteResponse> {
    return this.http.put<LoteResponse>(`${this.baseLotes}/${id}`, cambio);
  }

  eliminarLote(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseLotes}/${id}`);
  }
}
