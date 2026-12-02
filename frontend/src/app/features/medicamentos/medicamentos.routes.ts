import { Routes } from '@angular/router';

/** El acceso (solo REGENTE) lo protege `roleGuard` en la ruta padre. */
export const MEDICAMENTOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Medicamentos e inventario · Farmacia',
    loadComponent: () => import('./medicamentos.page').then((m) => m.MedicamentosPage),
  },
  {
    path: 'nuevo',
    title: 'Nuevo medicamento · Farmacia',
    loadComponent: () => import('./medicamento-form.page').then((m) => m.MedicamentoFormPage),
  },
  {
    path: ':id/editar',
    title: 'Editar medicamento · Farmacia',
    loadComponent: () => import('./medicamento-form.page').then((m) => m.MedicamentoFormPage),
  },
  {
    path: ':id',
    title: 'Lotes · Farmacia',
    loadComponent: () => import('./medicamento-detalle.page').then((m) => m.MedicamentoDetallePage),
  },
];
