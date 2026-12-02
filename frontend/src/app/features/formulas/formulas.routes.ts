import { Routes } from '@angular/router';

export const FORMULAS_ROUTES: Routes = [
  {
    path: '',
    title: 'Fórmulas · Farmacia',
    loadComponent: () => import('./formulas.page').then((m) => m.FormulasPage),
  },
];
