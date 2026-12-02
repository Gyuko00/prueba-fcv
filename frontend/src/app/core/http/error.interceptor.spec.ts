import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ApiError } from './api-error';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    sessionStorage.setItem(
      'farmacia.sesion',
      JSON.stringify({
        token: 't',
        expiraEn: new Date(Date.now() + 60_000).toISOString(),
        username: 'ana',
        rol: 'AUXILIAR',
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => sessionStorage.clear());

  it('mapea el ProblemDetail a ApiError', () => {
    let capturado!: ApiError;
    http.post(`${environment.apiUrl}/formulas/F-1/entregas`, {}).subscribe({ error: (e: ApiError) => (capturado = e) });
    controller.expectOne(`${environment.apiUrl}/formulas/F-1/entregas`).flush(
      {
        title: 'Operación no permitida',
        detail: 'El paciente es alérgico al principio activo.',
        codigo: 'ALERGIA_PRINCIPIO_ACTIVO',
        errores: { cantidad: 'debe ser mayor que 0' },
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );

    expect(capturado).toEqual({
      status: 422,
      titulo: 'Operación no permitida',
      detalle: 'El paciente es alérgico al principio activo.',
      codigo: 'ALERGIA_PRINCIPIO_ACTIVO',
      errores: { cantidad: 'debe ser mayor que 0' },
    });
  });

  it('usa un mensaje de conexión cuando el status es 0', () => {
    let capturado!: ApiError;
    http.get(`${environment.apiUrl}/formulas`).subscribe({ error: (e: ApiError) => (capturado = e) });
    controller.expectOne(`${environment.apiUrl}/formulas`).error(new ProgressEvent('error'));

    expect(capturado.status).toBe(0);
    expect(capturado.detalle).toContain('No hay conexión con el servidor');
  });

  it('401 fuera del login cierra la sesión y redirige a /login', () => {
    http.get(`${environment.apiUrl}/formulas`).subscribe({ error: () => undefined });
    controller.expectOne(`${environment.apiUrl}/formulas`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.autenticado()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });

  it('401 en el login no cierra sesión ni redirige y explica el error', () => {
    let capturado!: ApiError;
    http.post(`${environment.apiUrl}/auth/login`, {}).subscribe({ error: (e: ApiError) => (capturado = e) });
    controller.expectOne(`${environment.apiUrl}/auth/login`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.autenticado()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(capturado.detalle).toBe('Usuario o contraseña incorrectos.');
  });
});
