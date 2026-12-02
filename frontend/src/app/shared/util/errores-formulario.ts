import { AbstractControl } from '@angular/forms';

/**
 * Asigna los errores 400 por campo del backend al control correspondiente (`{servidor: mensaje}`).
 * Devuelve los mensajes que no corresponden a ningún campo, para mostrarlos en la alerta.
 * El error desaparece cuando la persona edita el campo (se recalcula la validez).
 */
export function aplicarErroresServidor(
  errores: Record<string, string> | undefined,
  campos: Record<string, AbstractControl>,
): string[] {
  const sobrantes: string[] = [];
  for (const [campo, mensaje] of Object.entries(errores ?? {})) {
    const control = campos[campo];
    if (control) {
      control.setErrors({ servidor: mensaje });
      control.markAsTouched();
    } else {
      sobrantes.push(mensaje);
    }
  }
  return sobrantes;
}

/** Mensaje del primer error del control (el del servidor tiene prioridad); null si no hay que mostrar nada. */
export function textoError(control: AbstractControl, mensajes: Record<string, string>): string | null {
  if (!control.errors || !(control.touched || control.dirty)) return null;
  const servidor = control.errors['servidor'];
  if (typeof servidor === 'string') return servidor;
  const clave = Object.keys(control.errors).find((k) => mensajes[k]);
  return clave ? mensajes[clave] : null;
}
