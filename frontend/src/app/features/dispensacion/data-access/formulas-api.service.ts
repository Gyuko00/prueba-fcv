import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { PagedModel } from '../../../core/http/paged-model';
import {
  EntregaRequest,
  EntregaResponse,
  FiltroFormulas,
  FormulaDetalle,
  FormulaResumen,
} from './formulas.models';

@Injectable({ providedIn: 'root' })
export class FormulasApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/formulas`;

  buscar(filtros: FiltroFormulas = {}): Observable<PagedModel<FormulaResumen>> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return this.http.get<PagedModel<FormulaResumen>>(this.base, { params });
  }

  detalle(numero: string): Observable<FormulaDetalle> {
    return this.http.get<FormulaDetalle>(this.url(numero));
  }

  entregas(numero: string): Observable<EntregaResponse[]> {
    return this.http.get<EntregaResponse[]>(`${this.url(numero)}/entregas`);
  }

  registrarEntrega(numero: string, entrega: EntregaRequest): Observable<EntregaResponse> {
    return this.http.post<EntregaResponse>(`${this.url(numero)}/entregas`, entrega);
  }

  anular(numero: string, motivo: string): Observable<FormulaDetalle> {
    return this.http.post<FormulaDetalle>(`${this.url(numero)}/anulacion`, { motivo });
  }

  private url(numero: string): string {
    return `${this.base}/${encodeURIComponent(numero)}`;
  }
}
