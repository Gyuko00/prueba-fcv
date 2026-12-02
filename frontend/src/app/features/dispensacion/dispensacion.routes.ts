import { Routes } from '@angular/router';

export const DISPENSACION_ROUTES: Routes = [
  {
    path: '',
    title: 'Dispensación · Farmacia',
    loadComponent: () => import('./dispensacion.page').then((m) => m.DispensacionPage),
  },
  {
    path: ':numero',
    title: 'Fórmula · Farmacia',
    loadComponent: () =>
      import('./pages/formula-detalle/formula-detalle.page').then((m) => m.FormulaDetallePage),
  },
];
