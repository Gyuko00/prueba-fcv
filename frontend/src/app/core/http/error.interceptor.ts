import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ApiError } from './api-error';

const MENSAJES: Record<number, { titulo: string; detalle: string }> = {
  400: { titulo: 'Solicitud no válida', detalle: 'Revise los datos ingresados.' },
  401: { titulo: 'Sesión no válida', detalle: 'Su sesión no es válida o expiró. Inicie sesión de nuevo.' },
  403: { titulo: 'Acceso denegado', detalle: 'Su rol no permite realizar esta acción.' },
  404: { titulo: 'No encontrado', detalle: 'El recurso solicitado no existe.' },
  409: { titulo: 'Conflicto', detalle: 'La operación entra en conflicto con el estado actual.' },
  422: { titulo: 'Operación no permitida', detalle: 'La operación incumple una regla de negocio.' },
};

const esLogin = (url: string) => url.endsWith('/auth/login');

function aTextoPlano(valor: unknown): Record<string, string> | undefined {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return undefined;
  const entradas = Object.entries(valor).filter(([, v]) => typeof v === 'string') as [string, string][];
  return entradas.length > 0 ? Object.fromEntries(entradas) : undefined;
}

export function aApiError(respuesta: HttpErrorResponse): ApiError {
  if (respuesta.status === 0) {
    return {
      status: 0,
      titulo: 'Sin conexión',
      detalle: 'No hay conexión con el servidor. Verifique la red e intente de nuevo.',
    };
  }

  const cuerpo = respuesta.error && typeof respuesta.error === 'object' ? respuesta.error : {};
  const base =
    respuesta.status === 401 && esLogin(respuesta.url ?? '')
      ? { titulo: 'No se pudo iniciar sesión', detalle: 'Usuario o contraseña incorrectos.' }
      : (MENSAJES[respuesta.status] ??
        (respuesta.status >= 500
          ? { titulo: 'Error del servidor', detalle: 'Ocurrió un error inesperado. Intente de nuevo más tarde.' }
          : { titulo: 'Error', detalle: 'No se pudo completar la operación.' }));

  return {
    status: respuesta.status,
    codigo: typeof cuerpo.codigo === 'string' ? cuerpo.codigo : undefined,
    titulo: typeof cuerpo.title === 'string' && cuerpo.title ? cuerpo.title : base.titulo,
    detalle: typeof cuerpo.detail === 'string' && cuerpo.detail ? cuerpo.detail : base.detalle,
    errores: aTextoPlano(cuerpo.errores),
  };
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) return throwError(() => error);

      if (error.status === 401 && !esLogin(req.url)) {
        const returnUrl = router.url;
        auth.logout();
        if (!returnUrl.startsWith('/login')) {
          void router.navigate(['/login'], { queryParams: { returnUrl } });
        }
      }
      return throwError(() => aApiError(error));
    }),
  );
};
