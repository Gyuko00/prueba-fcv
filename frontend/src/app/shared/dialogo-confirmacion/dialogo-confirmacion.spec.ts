import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DialogoConfirmacion } from './dialogo-confirmacion';

describe('DialogoConfirmacion con motivo', () => {
  let fixture: ComponentFixture<DialogoConfirmacion>;
  let el: HTMLElement;
  let confirmados: string[];

  beforeEach(async () => {
    TestBed.configureTestingModule({});
    fixture = TestBed.createComponent(DialogoConfirmacion);
    fixture.componentRef.setInput('abierto', true);
    fixture.componentRef.setInput('titulo', 'Anular fórmula');
    fixture.componentRef.setInput('mensaje', '¿Anular F-1?');
    fixture.componentRef.setInput('etiquetaMotivo', 'Motivo');
    confirmados = [];
    fixture.componentInstance.confirmado.subscribe((m) => confirmados.push(m));
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  const confirmar = () => el.querySelector<HTMLButtonElement>('button.boton')!;
  const escribir = async (texto: string) => {
    const area = el.querySelector<HTMLTextAreaElement>('textarea')!;
    area.value = texto;
    area.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  it('no confirma con un motivo menor a 5 caracteres', async () => {
    await escribir('abc');
    confirmar().click();
    await fixture.whenStable();
    expect(confirmados).toEqual([]);
    expect(el.textContent).toContain('entre 5 y 300 caracteres');
  });

  it('confirma entregando el motivo sin espacios sobrantes', async () => {
    await escribir('  Cambio de tratamiento ');
    confirmar().click();
    expect(confirmados).toEqual(['Cambio de tratamiento']);
  });
});
