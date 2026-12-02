import { Routes } from '@angular/router';

export const PACIENTES_ROUTES: Routes = [
  {
    path: '',
    title: 'Pacientes · Farmacia',
    loadComponent: () => import('./pacientes.page').then((m) => m.PacientesPage),
  },
];
