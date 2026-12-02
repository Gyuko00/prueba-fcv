import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Rol } from './auth.service';

/** Lee los roles permitidos de `route.data['roles']`. La autorización real la hace el backend. */
export const roleGuard: CanActivateFn = (route) => {
  const roles = (route.data['roles'] ?? []) as Rol[];
  if (inject(AuthService).tieneRol(...roles)) return true;
  return inject(Router).createUrlTree(['/dispensacion']);
};
