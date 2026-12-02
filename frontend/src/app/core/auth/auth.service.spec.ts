import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService, Sesion } from './auth.service';

const CLAVE = 'farmacia.sesion';

function crear(): { service: AuthService; http: HttpTestingController } {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { service: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
}

describe('AuthService', () => {
  beforeEach(() => sessionStorage.clear());

  it('login guarda la sesión en el signal y en sessionStorage', () => {
    const { service, http } = crear();
    const respuesta: Sesion = {
      token: 'abc',
      expiraEn: new Date(Date.now() + 3_600_000).toISOString(),
      username: 'gladys',
      rol: 'AUXILIAR',
    };

    service.login('gladys', 'secreto').subscribe();
    const req = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ username: 'gladys', password: 'secreto' });
    req.flush(respuesta);

    expect(service.autenticado()).toBe(true);
    expect(service.rol()).toBe('AUXILIAR');
    expect(service.tieneRol('REGENTE', 'AUXILIAR')).toBe(true);
    expect(service.tieneRol('MEDICO')).toBe(false);
    expect(JSON.parse(sessionStorage.getItem(CLAVE)!)).toEqual(respuesta);

    service.logout();
    expect(service.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });

  it('restaura una sesión vigente', () => {
    const vigente: Sesion = {
      token: 't',
      expiraEn: new Date(Date.now() + 60_000).toISOString(),
      username: 'ana',
      rol: 'REGENTE',
    };
    sessionStorage.setItem(CLAVE, JSON.stringify(vigente));
    expect(crear().service.sesion()).toEqual(vigente);
  });

  it('no restaura una sesión expirada', () => {
    sessionStorage.setItem(
      CLAVE,
      JSON.stringify({ token: 't', expiraEn: new Date(Date.now() - 1000).toISOString(), username: 'ana', rol: 'REGENTE' }),
    );
    const { service } = crear();
    expect(service.autenticado()).toBe(false);
    expect(sessionStorage.getItem(CLAVE)).toBeNull();
  });
});
