import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { errorInterceptor } from '../../../../core/http/error.interceptor';
import { environment } from '../../../../../environments/environment';
import { ItemFormula, LoteResponse } from '../../data-access/formulas.models';
import { ItemFormulaComponent } from './item-formula';

function lote(parcial: Partial<LoteResponse> & Pick<LoteResponse, 'id' | 'codigo'>): LoteResponse {
  return {
    medicamentoId: 1,
    medicamentoNombre: 'Losartán 50 mg',
    fechaVencimiento: '2027-06-30',
    existencias: 100,
    estado: 'DISPONIBLE',
    diasParaVencer: 200,
    ...parcial,
  };
}

function item(parcial: Partial<ItemFormula> = {}): ItemFormula {
  return {
    id: 7,
    medicamentoId: 1,
    medicamentoNombre: 'Losartán 50 mg',
    principioActivo: { id: 1, nombre: 'Losartán' },
    cantidadFormulada: 60,
    cantidadEntregada: 42,
    cantidadPendiente: 18,
    alergia: false,
    lotes: [lote({ id: 1, codigo: 'L-LS5610' })],
    ...parcial,
  };
}

describe('ItemFormulaComponent', () => {
  let fixture: ComponentFixture<ItemFormulaComponent>;
  let el: HTMLElement;

  async function montar(i: ItemFormula, opciones: { entregable?: boolean; puedeEntregar?: boolean } = {}) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    fixture = TestBed.createComponent(ItemFormulaComponent);
    fixture.componentRef.setInput('numero', 'F-21755');
    fixture.componentRef.setInput('item', i);
    fixture.componentRef.setInput('entregable', opciones.entregable ?? true);
    fixture.componentRef.setInput('puedeEntregar', opciones.puedeEntregar ?? true);
    el = fixture.nativeElement;
    await fixture.whenStable();
  }

  const radios = () => Array.from(el.querySelectorAll<HTMLInputElement>('input[type=radio]'));
  const cantidad = () => el.querySelector<HTMLInputElement>('input[type=number]')!;
  const enviar = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;

  async function escribir(valor: number) {
    cantidad().value = String(valor);
    cantidad().dispatchEvent(new Event('input'));
    cantidad().dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  async function elegir(indice: number) {
    radios()[indice].click();
    await fixture.whenStable();
  }

  it('con alergia muestra el bloqueo y no ofrece formulario', async () => {
    await montar(item({ alergia: true, principioActivo: { id: 2, nombre: 'Metamizol' } }));
    expect(el.textContent).toContain('Paciente alérgico a Metamizol. Entrega bloqueada.');
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelector('[role=alert]')).not.toBeNull();
  });

  it('con pendiente 0 indica que la fórmula está completa y no ofrece formulario', async () => {
    await montar(item({ cantidadPendiente: 0, cantidadEntregada: 60 }));
    expect(el.textContent).toContain('Fórmula completa para este medicamento');
    expect(el.querySelector('form')).toBeNull();
  });

  it('deshabilita los lotes no disponibles y muestra su motivo', async () => {
    await montar(
      item({
        lotes: [
          lote({ id: 1, codigo: 'L-OK' }),
          lote({ id: 2, codigo: 'L-VEN', estado: 'VENCIDO', diasParaVencer: -10 }),
          lote({ id: 3, codigo: 'L-PRX', estado: 'PROXIMO_A_VENCER', diasParaVencer: 9 }),
        ],
      }),
    );
    const [ok, vencido, proximo] = radios();
    expect(ok.disabled).toBe(false);
    expect(vencido.disabled).toBe(true);
    expect(proximo.disabled).toBe(true);
    expect(el.textContent).toContain('Lote vencido. No se puede entregar.');
    expect(el.textContent).toContain('Vence en 9 días');
  });

  it('avisa cuando ningún lote está disponible', async () => {
    await montar(item({ lotes: [lote({ id: 2, codigo: 'L-VEN', estado: 'VENCIDO', diasParaVencer: -1 })] }));
    expect(el.textContent).toContain('Ningún lote disponible');
  });

  it('mantiene el botón deshabilitado hasta elegir un lote', async () => {
    await montar(item());
    expect(enviar().disabled).toBe(true);
    await elegir(0);
    expect(enviar().disabled).toBe(false);
  });

  it('rechaza una cantidad mayor al pendiente y dice el límite', async () => {
    await montar(item());
    await elegir(0);
    await escribir(19);
    expect(el.querySelector('.ayuda')?.textContent).toContain('Máximo 18: es lo pendiente');
    expect(cantidad().getAttribute('aria-invalid')).toBe('true');

    await escribir(18);
    expect(cantidad().getAttribute('aria-invalid')).toBeNull();
  });

  it('rechaza cero y decimales', async () => {
    await montar(item());
    await elegir(0);
    await escribir(0);
    expect(el.querySelector('.ayuda')?.textContent).toContain('número entero de 1 o más');
    await escribir(2.5);
    expect(el.querySelector('.ayuda')?.textContent).toContain('número entero de 1 o más');
  });

  it('el máximo cambia con el lote elegido', async () => {
    await montar(
      item({
        cantidadPendiente: 50,
        lotes: [lote({ id: 1, codigo: 'L-POCO', existencias: 10 }), lote({ id: 2, codigo: 'L-MUCHO', existencias: 100 })],
      }),
    );
    await elegir(0);
    await escribir(11);
    expect(el.querySelector('.ayuda')?.textContent).toContain('Máximo 10: son las existencias del lote');

    await elegir(1);
    expect(cantidad().getAttribute('aria-invalid')).toBeNull();
    expect(el.querySelector('.ayuda')?.textContent).not.toContain('Máximo 10');
  });

  it('pide confirmación y registra la entrega', async () => {
    await montar(item({ cantidadPendiente: 20 }));
    const http = TestBed.inject(HttpTestingController);
    await elegir(0);
    await escribir(20);

    enviar().click();
    await fixture.whenStable();
    const dialogo = el.querySelector('[role=dialog]');
    expect(dialogo?.textContent).toContain('¿Entregar 20 Losartán 50 mg del lote L-LS5610?');

    const confirmar = Array.from(el.querySelectorAll('[role=dialog] button')).find((b) =>
      b.textContent?.includes('Entregar'),
    ) as HTMLButtonElement;
    confirmar.click();

    const req = http.expectOne(`${environment.apiUrl}/formulas/F-21755/entregas`);
    expect(req.request.body).toEqual({ itemId: 7, loteId: 1, cantidad: 20 });
    req.flush(
      {
        id: 1,
        itemId: 7,
        medicamentoNombre: 'Losartán 50 mg',
        loteCodigo: 'L-LS5610',
        cantidad: 20,
        entregadaEn: '2026-12-02T14:00:00Z',
        usuario: 'gladys',
        cantidadPendiente: 0,
        existenciasLote: 80,
      },
      { status: 201, statusText: 'Created' },
    );
    await fixture.whenStable();
    expect(el.textContent).toContain('Entregadas 20 unidades de Losartán 50 mg del lote L-LS5610');
  });

  it('muestra el error del backend con su código', async () => {
    await montar(item({ cantidadPendiente: 20 }));
    const http = TestBed.inject(HttpTestingController);
    await elegir(0);
    await escribir(5);
    enviar().click();
    await fixture.whenStable();
    (el.querySelectorAll('[role=dialog] button')[1] as HTMLButtonElement).click();

    http.expectOne(`${environment.apiUrl}/formulas/F-21755/entregas`).flush(
      { title: 'Operación no permitida', detail: 'El lote vence en 9 días.', codigo: 'LOTE_PROXIMO_A_VENCER' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await fixture.whenStable();
    const alerta = el.querySelector('[role=alert]');
    expect(alerta?.textContent).toContain('El lote vence en 9 días.');
    expect(alerta?.textContent).toContain('LOTE_PROXIMO_A_VENCER');
  });
});
