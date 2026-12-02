import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MedicamentoOpcion } from './data-access/formulas.models';

export const MAX_ITEMS = 20;
export const MAX_CANTIDAD = 10000;

export interface ItemForm {
  medicamento: FormControl<MedicamentoOpcion | null>;
  cantidad: FormControl<number | null>;
}

const entero = (c: AbstractControl): ValidationErrors | null =>
  c.value === null || Number.isInteger(c.value) ? null : { entero: true };

export function crearItem(): FormGroup<ItemForm> {
  return new FormGroup<ItemForm>({
    medicamento: new FormControl<MedicamentoOpcion | null>(null, Validators.required),
    cantidad: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
      Validators.max(MAX_CANTIDAD),
      entero,
    ]),
  });
}

const entre1y20 = (c: AbstractControl): ValidationErrors | null => {
  const n = (c as FormArray).length;
  return n < 1 ? { minItems: true } : n > MAX_ITEMS ? { maxItems: true } : null;
};

/** Marca los medicamentos que aparecen más de una vez (la regla real, RN10, la aplica el backend). */
export function sinMedicamentosRepetidos(grupo: AbstractControl): ValidationErrors | null {
  const items = grupo.get('items') as FormArray<FormGroup<ItemForm>> | null;
  if (!items) return null;
  const vistos = new Map<number, { nombre: string; veces: number }>();
  for (const g of items.controls) {
    const m = g.controls.medicamento.value;
    if (!m) continue;
    const previo = vistos.get(m.id);
    vistos.set(m.id, { nombre: m.nombre, veces: (previo?.veces ?? 0) + 1 });
  }
  const repetidos = [...vistos.values()].filter((v) => v.veces > 1).map((v) => v.nombre);
  return repetidos.length > 0 ? { repetido: repetidos } : null;
}

export function crearFormularioFormula() {
  return new FormGroup(
    {
      documento: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/^[0-9]{5,15}$/)],
      }),
      items: new FormArray<FormGroup<ItemForm>>([crearItem()], entre1y20),
    },
    { validators: sinMedicamentosRepetidos },
  );
}
