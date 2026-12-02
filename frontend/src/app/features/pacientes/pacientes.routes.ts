import { Routes } from '@angular/router';
import { roleGuard } from '../../core/auth/role.guard';

export const PACIENTES_ROUTES: Routes = [
  {
    path: '',
    title: 'Pacientes · Farmacia',
    loadComponent: () => import('./pacientes.page').then((m) => m.PacientesPage),
  },
  {
    path: 'nuevo',
    title: 'Nuevo paciente · Farmacia',
    canActivate: [roleGuard],
    data: { roles: ['REGENTE'] },
    loadComponent: () => import('./paciente-form.page').then((m) => m.PacienteFormPage),
  },
  {
    path: ':id/editar',
    title: 'Editar paciente · Farmacia',
    canActivate: [roleGuard],
    data: { roles: ['REGENTE'] },
    loadComponent: () => import('./paciente-form.page').then((m) => m.PacienteFormPage),
  },
];
