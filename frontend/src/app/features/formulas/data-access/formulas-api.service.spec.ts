import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { FormulasApi } from './formulas-api.service';

const API = environment.apiUrl;
const pagina = (content: unknown[]) => ({ content, page: { size: 5, number: 0, totalElements: content.length, totalPages: 1 } });

describe('FormulasApi (formulas)', () => {
  let service: FormulasApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(FormulasApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listar envía solo los filtros con valor', () => {
    service.listar({ documento: '123456', estado: 'ANULADA', page: 2, size: 20 }).subscribe();
    const req = http.expectOne((r) => r.url === `${API}/formulas`);
    expect(req.request.params.get('documento')).toBe('123456');
    expect(req.request.params.get('estado')).toBe('ANULADA');
    expect(req.request.params.get('page')).toBe('2');
    req.flush(pagina([]));
  });

  it('crear hace POST con el body del contrato', () => {
    const cuerpo = { documentoPaciente: '1032456789', items: [{ medicamentoId: 4, cantidad: 30 }] };
    service.crear(cuerpo).subscribe();
    const req = http.expectOne(`${API}/formulas`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(cuerpo);
    req.flush({ numero: 'F-30001' }, { status: 201, statusText: 'Created' });
  });

  it('buscarPaciente consulta ?q= y devuelve solo el documento exacto', () => {
    let resultado: unknown = 'sin respuesta';
    service.buscarPaciente('1032456789').subscribe((p) => (resultado = p));
    const req = http.expectOne((r) => r.url === `${API}/pacientes`);
    expect(req.request.params.get('q')).toBe('1032456789');
    req.flush(
      pagina([
        { id: 1, documento: '10324567890', nombre: 'Otro', alergias: [] },
        { id: 2, documento: '1032456789', nombre: 'Gladys', alergias: [] },
      ]),
    );
    expect(resultado).toEqual({ id: 2, documento: '1032456789', nombre: 'Gladys', alergias: [] });
  });

  it('buscarPaciente devuelve null si no existe', () => {
    let resultado: unknown = 'sin respuesta';
    service.buscarPaciente('99999999').subscribe((p) => (resultado = p));
    http.expectOne((r) => r.url === `${API}/pacientes`).flush(pagina([]));
    expect(resultado).toBeNull();
  });

  it('buscarMedicamentos consulta ?q= y devuelve el contenido', () => {
    let resultado: unknown[] = [];
    service.buscarMedicamentos('losa').subscribe((m) => (resultado = m));
    const req = http.expectOne((r) => r.url === `${API}/medicamentos`);
    expect(req.request.params.get('q')).toBe('losa');
    req.flush(pagina([{ id: 1, nombre: 'Losartán 50 mg', principioActivo: { id: 1, nombre: 'Losartán' } }]));
    expect(resultado).toHaveLength(1);
  });
});
