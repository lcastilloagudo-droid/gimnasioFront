import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'planes' },
  {
    path: 'planes',
    loadComponent: () => import('./pages/planes/planes.page').then((m) => m.PlanesPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  { path: '**', redirectTo: 'planes' },
];
