import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/** Agrega el token solo a las peticiones dirigidas al API propio. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).sesion()?.token;
  if (!token || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
