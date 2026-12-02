import { crearFormularioLote } from './lote-form';

describe('formulario de lote', () => {
  it('valida el patrón del código (3 a 30, mayúsculas, números y guion)', () => {
    const codigo = crearFormularioLote().controls.codigo;
    for (const malo of ['', 'AB', 'l-ls5610', 'LS 5610', 'LS_5610', 'A'.repeat(31)]) {
      codigo.setValue(malo);
      expect(codigo.invalid).toBe(true);
    }
    for (const bueno of ['ABC', 'L-LS5610', 'A'.repeat(30)]) {
      codigo.setValue(bueno);
      expect(codigo.valid).toBe(true);
    }
  });

  it('exige existencias enteras y no negativas', () => {
    const existencias = crearFormularioLote().controls.existencias;
    existencias.setValue(-1);
    expect(existencias.hasError('min')).toBe(true);
    existencias.setValue(1.5);
    expect(existencias.hasError('entero')).toBe(true);
    existencias.setValue(null);
    expect(existencias.hasError('required')).toBe(true);
    existencias.setValue(0);
    expect(existencias.valid).toBe(true);
  });

  it('exige la fecha de vencimiento', () => {
    const form = crearFormularioLote();
    form.setValue({ codigo: 'L-001', fechaVencimiento: '', existencias: 10 });
    expect(form.controls.fechaVencimiento.hasError('required')).toBe(true);
    form.controls.fechaVencimiento.setValue('2027-06-30');
    expect(form.valid).toBe(true);
  });
});
