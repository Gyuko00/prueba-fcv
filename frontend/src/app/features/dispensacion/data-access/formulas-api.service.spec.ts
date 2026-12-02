import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { FormulasApiService } from './formulas-api.service';

const BASE = `${environment.apiUrl}/formulas`;

describe('FormulasApiService', () => {
  let service: FormulasApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(FormulasApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('buscar envía solo los filtros definidos', () => {
    service.buscar({ documento: '1032456789', estado: 'ACTIVA', page: 0, size: 50, numero: '' }).subscribe();
    const req = http.expectOne((r) => r.url === BASE);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('documento')).toBe('1032456789');
    expect(req.request.params.get('estado')).toBe('ACTIVA');
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.get('size')).toBe('50');
    expect(req.request.params.has('numero')).toBe(false);
    req.flush({ content: [], page: { size: 50, number: 0, totalElements: 0, totalPages: 0 } });
  });

  it('detalle consulta /formulas/{numero}', () => {
    service.detalle('F-21755').subscribe();
    const req = http.expectOne(`${BASE}/F-21755`);
    expect(req.request.method).toBe('GET');
    req.flush({});
  });

  it('entregas consulta el historial', () => {
    service.entregas('F-21755').subscribe();
    const req = http.expectOne(`${BASE}/F-21755/entregas`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('registrarEntrega hace POST con el body del contrato', () => {
    service.registrarEntrega('F-21755', { itemId: 3, loteId: 9, cantidad: 20 }).subscribe();
    const req = http.expectOne(`${BASE}/F-21755/entregas`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ itemId: 3, loteId: 9, cantidad: 20 });
    req.flush({});
  });

  it('anular hace POST de {motivo} a /anulacion', () => {
    service.anular('F-21755', 'Cambio de tratamiento').subscribe();
    const req = http.expectOne(`${BASE}/F-21755/anulacion`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ motivo: 'Cambio de tratamiento' });
    req.flush({});
  });
});
