import { Routes } from '@angular/router';
import { permitirRoles } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
  },
  {
    path: 'planes',
    loadComponent: () => import('./pages/planes/planes.page').then((m) => m.PlanesPage),
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'torno',
    canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
    loadComponent: () => import('./pages/torno/torno.page').then((m) => m.TornoPage),
  },
  {
    path: 'actividades',
    loadComponent: () =>
      import('./pages/actividades/actividades.page').then((m) => m.ActividadesPage),
  },
  {
    path: 'registro',
    loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'socios',
    canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
    loadComponent: () => import('./pages/socios/socios.page').then((m) => m.SociosPage),
  },
  {
    path: 'cuotas',
    canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
    loadComponent: () => import('./pages/cuotas/cuotas.page').then((m) => m.CuotasPage),
  },
  {
    path: 'mi-ficha',
    canActivate: [permitirRoles('SOCIO')],
    loadComponent: () => import('./pages/mi-ficha/mi-ficha.page').then((m) => m.MiFichaPage),
  },
  {
    path: 'mis-cuotas',
    canActivate: [permitirRoles('SOCIO')],
    loadComponent: () => import('./pages/mis-cuotas/mis-cuotas.page').then((m) => m.MisCuotasPage),
  },
  {
    path: 'admin',
    canActivate: [permitirRoles('ADMIN')],
    canActivateChild: [permitirRoles('ADMIN')],
    loadComponent: () => import('./pages/admin/admin.page').then((m) => m.AdminPage),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'socios' },
      {
        path: 'socios',
        data: { administrarEstado: true },
        loadComponent: () => import('./pages/socios/socios.page').then((m) => m.SociosPage),
      },
      {
        path: 'cuotas',
        loadComponent: () =>
          import('./pages/admin/admin-cuotas.page').then((m) => m.AdminCuotasPage),
      },
      {
        path: 'ingresos',
        loadComponent: () =>
          import('./pages/admin/admin-ingresos.page').then((m) => m.AdminIngresosPage),
      },
    ],
  },
  {
    path: 'socios/nuevo',
    canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
    loadComponent: () => import('./pages/socio-alta/socio-alta.page').then((m) => m.SocioAltaPage),
  },
  {
    path: 'socios/:id/editar',
    canActivate: [permitirRoles('ADMIN', 'RECEPCION')],
    loadComponent: () =>
      import('./pages/socio-edicion/socio-edicion.page').then((m) => m.SocioEdicionPage),
  },
  { path: '**', redirectTo: 'planes' },
];
