import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { PacientesApi } from './pacientes-api.service';

const BASE = `${environment.apiUrl}/pacientes`;

describe('PacientesApi', () => {
  let service: PacientesApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PacientesApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar envía q, page y size', () => {
    service.listar({ q: 'gladys', page: 1, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url === BASE);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('q')).toBe('gladys');
    expect(req.request.params.get('page')).toBe('1');
    req.flush({ content: [], page: { size: 20, number: 1, totalElements: 0, totalPages: 0 } });
  });

  it('obtener, crear, actualizar y eliminar usan los verbos y rutas del contrato', () => {
    const cuerpo = { documento: '1032456789', nombre: 'Gladys Pabón', alergias: ['Metamizol'] };

    service.obtener(5).subscribe();
    expect(http.expectOne(`${BASE}/5`).request.method).toBe('GET');

    service.crear(cuerpo).subscribe();
    const crear = http.expectOne(BASE);
    expect(crear.request.method).toBe('POST');
    expect(crear.request.body).toEqual(cuerpo);

    service.actualizar(5, cuerpo).subscribe();
    const actualizar = http.expectOne(`${BASE}/5`);
    expect(actualizar.request.method).toBe('PUT');
    expect(actualizar.request.body).toEqual(cuerpo);

    service.eliminar(5).subscribe();
    expect(http.expectOne(`${BASE}/5`).request.method).toBe('DELETE');
  });

  it('principiosActivos consulta ?q= y acepta lista simple o paginada', () => {
    let a: unknown[] = [];
    let b: unknown[] = [];
    service.principiosActivos('meta').subscribe((r) => (a = r));
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/principios-activos`);
    expect(req.request.params.get('q')).toBe('meta');
    req.flush([{ id: 1, nombre: 'Metamizol' }]);
    expect(a).toHaveLength(1);

    service.principiosActivos('met').subscribe((r) => (b = r));
    http
      .expectOne((r) => r.url === `${environment.apiUrl}/principios-activos`)
      .flush({ content: [{ id: 1, nombre: 'Metamizol' }], page: { size: 20, number: 0, totalElements: 1, totalPages: 1 } });
    expect(b).toHaveLength(1);
  });
});
