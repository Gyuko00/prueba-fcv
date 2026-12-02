import { FormControl, FormGroup, Validators } from '@angular/forms';

export function crearFormularioMedicamento() {
  return new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(150)],
    }),
    principioActivo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
  });
}

export const MENSAJES_MEDICAMENTO = {
  nombre: {
    required: 'Ingrese el nombre.',
    minlength: 'El nombre debe tener al menos 2 caracteres.',
    maxlength: 'El nombre no puede superar 150 caracteres.',
  },
  principioActivo: {
    required: 'Ingrese el principio activo.',
    minlength: 'El principio activo debe tener al menos 2 caracteres.',
  },
};
