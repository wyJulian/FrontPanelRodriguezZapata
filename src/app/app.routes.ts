import { Routes } from '@angular/router';
import { authGuard, pageGuard } from './core/auth/auth.guard';
import { Shell } from './layout/shell/shell';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar',
    loadComponent: () => import('./pages/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'recuperar',
    title: 'Recuperar contraseña',
    loadComponent: () =>
      import('./pages/forgot-password/forgot-password-page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'restablecer',
    title: 'Contraseña nueva',
    loadComponent: () =>
      import('./pages/reset-password/reset-password-page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'confirmar-correo',
    title: 'Confirma tu correo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/confirm-email/confirm-email-page').then((m) => m.ConfirmEmailPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    canActivateChild: [pageGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        title: 'Inicio',
        loadComponent: () => import('./pages/home/home-page').then((m) => m.HomePage),
      },
      {
        path: 'ajustes',
        title: 'Mi cuenta',
        loadComponent: () => import('./pages/account/account-page').then((m) => m.AccountPage),
      },
      {
        path: 'resultados',
        title: 'Resultados',
        loadComponent: () => import('./pages/results/results-page').then((m) => m.ResultsPage),
      },
      {
        path: 'viajes',
        title: 'Viajes',
        loadComponent: () => import('./pages/trips/trips-page').then((m) => m.TripsPage),
      },
      {
        path: 'gastos',
        title: 'Gastos',
        loadComponent: () => import('./pages/expenses/expenses-page').then((m) => m.ExpensesPage),
      },
      {
        path: 'volquetas/:id',
        title: 'Ficha de volqueta',
        loadComponent: () =>
          import('./pages/truck-sheet/truck-sheet-page').then((m) => m.TruckSheetPage),
      },
      {
        path: 'volquetas',
        title: 'Volquetas',
        loadComponent: () => import('./pages/trucks/trucks-page').then((m) => m.TrucksPage),
      },
      {
        path: 'cartera',
        title: 'Cartera',
        loadComponent: () =>
          import('./pages/portfolio/portfolio-page').then((m) => m.PortfolioPage),
      },
      {
        path: 'relaciones',
        title: 'Relaciones',
        loadComponent: () =>
          import('./pages/billing-statements/billing-statements-page').then(
            (m) => m.BillingStatementsPage,
          ),
      },
      {
        path: 'por-pagar',
        title: 'Por pagar',
        loadComponent: () => import('./pages/payables/payables-page').then((m) => m.PayablesPage),
      },
      {
        path: 'calendario',
        title: 'Calendario',
        loadComponent: () => import('./pages/calendar/calendar-page').then((m) => m.CalendarPage),
      },
      {
        path: 'clientes',
        title: 'Clientes',
        loadComponent: () => import('./pages/clients/clients-page').then((m) => m.ClientsPage),
      },
      {
        path: 'obras',
        title: 'Obras',
        loadComponent: () =>
          import('./pages/worksites/worksites-page').then((m) => m.WorksitesPage),
      },
      {
        path: 'materiales',
        title: 'Materiales',
        loadComponent: () =>
          import('./pages/materials/materials-page').then((m) => m.MaterialsPage),
      },
      {
        path: 'empresa',
        title: 'Empresa',
        loadComponent: () => import('./pages/company/company-page').then((m) => m.CompanyPage),
      },
      {
        path: 'usuarios',
        title: 'Usuarios',
        loadComponent: () => import('./pages/users/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'roles',
        title: 'Roles y permisos',
        loadComponent: () => import('./pages/roles/roles-page').then((m) => m.RolesPage),
      },
      {
        path: 'paginas',
        title: 'Páginas',
        loadComponent: () =>
          import('./pages/page-catalog/page-catalog-page').then((m) => m.PageCatalogPage),
      },
      {
        path: '**',
        title: 'No encontrada',
        loadComponent: () => import('./pages/not-found/not-found-page').then((m) => m.NotFoundPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
