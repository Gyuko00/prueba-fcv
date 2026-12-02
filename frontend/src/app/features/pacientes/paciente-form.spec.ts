import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { errorInterceptor } from '../../core/http/error.interceptor';
import { aplicarErroresServidor, textoError } from '../../shared/util/errores-formulario';
import { MENSAJES_DOCUMENTO, crearFormularioPaciente } from './paciente-form';
import { PacienteFormPage } from './paciente-form.page';

describe('formulario de paciente', () => {
  it('valida el patrón del documento (5 a 15 dígitos)', () => {
    const doc = crearFormularioPaciente().controls.documento;
    for (const malo of ['', '1234', '1234567890123456', '12.345.678', 'ABC12345']) {
      doc.setValue(malo);
      expect(doc.invalid).toBe(true);
    }
    for (const bueno of ['12345', '1032456789', '123456789012345']) {
      doc.setValue(bueno);
      expect(doc.valid).toBe(true);
    }
  });

  it('valida el largo del nombre (2 a 150)', () => {
    const nombre = crearFormularioPaciente().controls.nombre;
    nombre.setValue('A');
    expect(nombre.hasError('minlength')).toBe(true);
    nombre.setValue('A'.repeat(151));
    expect(nombre.hasError('maxlength')).toBe(true);
    nombre.setValue('Ana');
    expect(nombre.valid).toBe(true);
  });

  it('mapea los errores 400 por campo al control y deja el resto para la alerta', () => {
    const form = crearFormularioPaciente();
    const sueltos = aplicarErroresServidor(
      { documento: 'Ya existe un paciente con ese documento', otro: 'Error general' },
      { ...form.controls },
    );
    expect(sueltos).toEqual(['Error general']);
    expect(textoError(form.controls.documento, MENSAJES_DOCUMENTO)).toBe('Ya existe un paciente con ese documento');

    // al editar el campo el error del servidor desaparece
    form.controls.documento.setValue('12345678');
    expect(form.controls.documento.valid).toBe(true);
  });
});

describe('PacienteFormPage', () => {
  it('muestra junto al campo el error 400 del backend', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const fixture = TestBed.createComponent(PacienteFormPage);
    const el: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();

    const escribir = (id: string, valor: string) => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    };

    // documento inválido: no se envía y se muestra el patrón
    escribir('documento', '123');
    escribir('nombre', 'Ana Pérez');
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await fixture.whenStable();
    http.expectNone(`${environment.apiUrl}/pacientes`);
    expect(el.querySelector('#documento-error')?.textContent).toContain('5 a 15 dígitos');

    // documento válido: el backend lo rechaza y el mensaje aparece en el campo
    escribir('documento', '12345678');
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    const req = http.expectOne(`${environment.apiUrl}/pacientes`);
    expect(req.request.body).toEqual({ documento: '12345678', nombre: 'Ana Pérez', alergias: [] });
    req.flush(
      { title: 'Solicitud no válida', detail: 'Hay datos incorrectos.', errores: { documento: 'Ya existe un paciente con ese documento' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();

    expect(el.querySelector('#documento-error')?.textContent).toContain('Ya existe un paciente con ese documento');
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Hay datos incorrectos.');
  });
});
