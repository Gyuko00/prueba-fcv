import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    sessionStorage.setItem(
      'farmacia.sesion',
      JSON.stringify({
        token: 'jwt-123',
        expiraEn: new Date(Date.now() + 60_000).toISOString(),
        username: 'ana',
        rol: 'MEDICO',
      }),
    );
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => sessionStorage.clear());

  it('agrega Authorization a las peticiones al API', () => {
    http.get(`${environment.apiUrl}/formulas`).subscribe();
    const req = controller.expectOne(`${environment.apiUrl}/formulas`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-123');
    req.flush({});
  });

  it('no agrega Authorization a otros orígenes', () => {
    http.get('https://externo.example.com/datos').subscribe();
    const req = controller.expectOne('https://externo.example.com/datos');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
