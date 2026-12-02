import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

export const FORMULAS_ROUTES: Routes = [
  {
    path: '',
    title: 'Fórmulas · Farmacia',
    loadComponent: () => import('./formulas.page').then((m) => m.FormulasPage),
  },
  {
    path: 'nueva',
    title: 'Nueva fórmula · Farmacia',
    canActivate: [roleGuard],
    data: { roles: ['MEDICO'] },
    loadComponent: () => import('./formula-nueva.page').then((m) => m.FormulaNuevaPage),
  },
];
