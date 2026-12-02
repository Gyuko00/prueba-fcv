import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión · Farmacia',
    loadComponent: () => import('./features/auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell/shell').then((m) => m.Shell),
    children: [
      {
        path: 'dispensacion',
        loadChildren: () => import('./features/dispensacion/dispensacion.routes').then((m) => m.DISPENSACION_ROUTES),
      },
      {
        path: 'formulas',
        loadChildren: () => import('./features/formulas/formulas.routes').then((m) => m.FORMULAS_ROUTES),
      },
      {
        path: 'pacientes',
        canActivate: [roleGuard],
        data: { roles: ['REGENTE', 'MEDICO'] },
        loadChildren: () => import('./features/pacientes/pacientes.routes').then((m) => m.PACIENTES_ROUTES),
      },
      {
        path: 'medicamentos',
        canActivate: [roleGuard],
        data: { roles: ['REGENTE'] },
        loadChildren: () => import('./features/medicamentos/medicamentos.routes').then((m) => m.MEDICAMENTOS_ROUTES),
      },
      { path: '', pathMatch: 'full', redirectTo: 'dispensacion' },
    ],
  },
  { path: '**', redirectTo: 'dispensacion' },
];
