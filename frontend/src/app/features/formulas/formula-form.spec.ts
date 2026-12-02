import { MedicamentoOpcion } from './data-access/formulas.models';
import { MAX_ITEMS, crearFormularioFormula, crearItem } from './formula-form';

const med = (id: number, nombre: string): MedicamentoOpcion => ({
  id,
  nombre,
  principioActivo: { id: id * 10, nombre: `PA ${nombre}` },
});

describe('formulario de fórmula', () => {
  it('nace con un ítem y es inválido hasta completarlo', () => {
    const form = crearFormularioFormula();
    expect(form.controls.items.length).toBe(1);
    expect(form.invalid).toBe(true);
  });

  it('es válido con documento, medicamento y cantidad correctos', () => {
    const form = crearFormularioFormula();
    form.controls.documento.setValue('1032456789');
    form.controls.items.at(0).setValue({ medicamento: med(1, 'Losartán'), cantidad: 30 });
    expect(form.valid).toBe(true);
  });

  it('marca el medicamento repetido', () => {
    const form = crearFormularioFormula();
    form.controls.items.push(crearItem());
    form.controls.items.at(0).patchValue({ medicamento: med(1, 'Losartán'), cantidad: 10 });
    form.controls.items.at(1).patchValue({ medicamento: med(1, 'Losartán'), cantidad: 5 });
    expect(form.errors).toEqual({ repetido: ['Losartán'] });

    form.controls.items.at(1).patchValue({ medicamento: med(2, 'Omeprazol') });
    expect(form.hasError('repetido')).toBe(false);
  });

  it('exige al menos un ítem', () => {
    const form = crearFormularioFormula();
    form.controls.items.removeAt(0);
    expect(form.controls.items.hasError('minItems')).toBe(true);
    expect(form.invalid).toBe(true);
  });

  it('no admite más de 20 ítems', () => {
    const form = crearFormularioFormula();
    for (let i = 1; i <= MAX_ITEMS; i++) form.controls.items.push(crearItem());
    expect(form.controls.items.length).toBe(MAX_ITEMS + 1);
    expect(form.controls.items.hasError('maxItems')).toBe(true);
  });

  it('valida el rango y el tipo de la cantidad', () => {
    const cantidad = crearItem().controls.cantidad;
    cantidad.setValue(0);
    expect(cantidad.hasError('min')).toBe(true);
    cantidad.setValue(10001);
    expect(cantidad.hasError('max')).toBe(true);
    cantidad.setValue(2.5);
    expect(cantidad.hasError('entero')).toBe(true);
    cantidad.setValue(null);
    expect(cantidad.hasError('required')).toBe(true);
    cantidad.setValue(10000);
    expect(cantidad.valid).toBe(true);
    cantidad.setValue(1);
    expect(cantidad.valid).toBe(true);
  });

  it('valida el patrón del documento', () => {
    const doc = crearFormularioFormula().controls.documento;
    doc.setValue('1234');
    expect(doc.hasError('pattern')).toBe(true);
    doc.setValue('12a456');
    expect(doc.hasError('pattern')).toBe(true);
    doc.setValue('12345');
    expect(doc.valid).toBe(true);
  });
});
