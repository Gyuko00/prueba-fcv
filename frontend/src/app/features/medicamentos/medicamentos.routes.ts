import { Routes } from '@angular/router';

export const MEDICAMENTOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Medicamentos e inventario · Farmacia',
    loadComponent: () => import('./medicamentos.page').then((m) => m.MedicamentosPage),
  },
];
