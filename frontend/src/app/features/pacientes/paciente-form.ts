import { FormControl, FormGroup, Validators } from '@angular/forms';

export function crearFormularioPaciente() {
  return new FormGroup({
    documento: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[0-9]{5,15}$/)],
    }),
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(150)],
    }),
    alergias: new FormControl<string[]>([], { nonNullable: true }),
  });
}

export const MENSAJES_DOCUMENTO = {
  required: 'Ingrese el documento.',
  pattern: 'El documento tiene de 5 a 15 dígitos, sin puntos ni letras.',
};

export const MENSAJES_NOMBRE = {
  required: 'Ingrese el nombre.',
  minlength: 'El nombre debe tener al menos 2 caracteres.',
  maxlength: 'El nombre no puede superar 150 caracteres.',
};
