import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { MedicamentosApi } from './medicamentos-api.service';

const API = environment.apiUrl;

describe('MedicamentosApi', () => {
  let service: MedicamentosApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MedicamentosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar envía q, page y size', () => {
    service.listar({ q: 'losa', page: 0, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url === `${API}/medicamentos`);
    expect(req.request.params.get('q')).toBe('losa');
    expect(req.request.params.get('size')).toBe('20');
    req.flush({ content: [], page: { size: 20, number: 0, totalElements: 0, totalPages: 0 } });
  });

  it('CRUD de medicamentos con los verbos del contrato', () => {
    const cuerpo = { nombre: 'Losartán 50 mg', principioActivo: 'Losartán' };

    service.crear(cuerpo).subscribe();
    const crear = http.expectOne(`${API}/medicamentos`);
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(cuerpo);

    service.actualizar(3, cuerpo).subscribe();
    expect(http.expectOne(`${API}/medicamentos/3`).request.method).toBe('PUT');

    service.eliminar(3).subscribe();
    expect(http.expectOne(`${API}/medicamentos/3`).request.method).toBe('DELETE');
  });

  it('lotes consulta por medicamentoId', () => {
    service.lotes(3).subscribe();
    const req = http.expectOne((r) => r.url === `${API}/lotes`);
    expect(req.request.params.get('medicamentoId')).toBe('3');
    req.flush({ content: [], page: { size: 100, number: 0, totalElements: 0, totalPages: 0 } });
  });

  it('crea, corrige el vencimiento y elimina lotes', () => {
    const lote = { codigo: 'L-LS5610', medicamentoId: 3, fechaVencimiento: '2027-06-30', existencias: 100 };
    service.crearLote(lote).subscribe();
    const crear = http.expectOne(`${API}/lotes`);
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(lote);

    service.actualizarLote(8, { fechaVencimiento: '2027-12-31' }).subscribe();
    const put = http.expectOne(`${API}/lotes/8`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body).toEqual({ fechaVencimiento: '2027-12-31' });

    service.eliminarLote(8).subscribe();
    expect(http.expectOne(`${API}/lotes/8`).request.method).toBe('DELETE');
  });
});
