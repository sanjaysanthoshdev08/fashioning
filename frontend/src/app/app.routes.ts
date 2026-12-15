import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guards';

export const routes: Routes = [
  { path: '', title: 'Fashioning', loadComponent: () => import('./pages/home-page').then((m) => m.HomePage) },
  {
    path: 'login',
    title: 'Log in · Fashioning',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create account · Fashioning',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password · Fashioning',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/forgot-password-page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'reset-password',
    title: 'Reset password · Fashioning',
    loadComponent: () => import('./pages/reset-password-page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'dashboard',
    title: 'Dashboard · Fashioning',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/dashboard-page').then((m) => m.DashboardPage),
  },
  { path: 'privacy', title: 'Privacy Policy · Fashioning', loadComponent: () => import('./pages/legal-pages').then((m) => m.PrivacyPage) },
  { path: 'terms', title: 'Terms of Service · Fashioning', loadComponent: () => import('./pages/legal-pages').then((m) => m.TermsPage) },
  { path: '**', title: 'Not found · Fashioning', loadComponent: () => import('./pages/not-found-page').then((m) => m.NotFoundPage) },
];
