import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'planes' },
  {
    path: 'planes',
    loadComponent: () => import('./pages/planes/planes.page').then((m) => m.PlanesPage),
  },
  { path: '**', redirectTo: 'planes' },
];
