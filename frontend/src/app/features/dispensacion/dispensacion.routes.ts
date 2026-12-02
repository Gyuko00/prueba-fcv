import { Routes } from '@angular/router';

export const DISPENSACION_ROUTES: Routes = [
  {
    path: '',
    title: 'Dispensación · Farmacia',
    loadComponent: () => import('./dispensacion.page').then((m) => m.DispensacionPage),
  },
];
