import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';

const entero = (c: AbstractControl): ValidationErrors | null =>
  c.value === null || Number.isInteger(c.value) ? null : { entero: true };

export function crearFormularioLote() {
  return new FormGroup({
    codigo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[A-Z0-9-]{3,30}$/)],
    }),
    fechaVencimiento: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    existencias: new FormControl<number | null>(null, [Validators.required, Validators.min(0), entero]),
  });
}

export const MENSAJES_LOTE = {
  codigo: {
    required: 'Ingrese el código del lote.',
    pattern: 'Use de 3 a 30 caracteres: mayúsculas, números y guion.',
  },
  fechaVencimiento: { required: 'Ingrese la fecha de vencimiento.' },
  existencias: {
    required: 'Ingrese las existencias.',
    min: 'Las existencias no pueden ser negativas.',
    entero: 'Ingrese un número entero.',
  },
};
