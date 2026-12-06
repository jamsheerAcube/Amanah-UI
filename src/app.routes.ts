import { Routes } from '@angular/router';
import { authGuard, guestGuard, permissionsGuard } from './app/core/guards/auth.guard';
import { AppLayout } from './app/layout/component/app.layout';
import { Notfound } from './app/pages/notfound/notfound';

export const appRoutes: Routes = [
    { path: '', pathMatch: 'full', redirectTo: 'login' },
    {
        path: 'login',
        canActivate: [guestGuard],
        title: 'Login',
        loadComponent: () => import('./app/pages/auth/login/login.component').then((module) => module.LoginComponent)
    },
    {
        path: 'forgot-password',
        title: 'Forgot Password',
        loadComponent: () => import('./app/pages/auth/forgot-password/forgot-password.component').then((module) => module.ForgotPasswordComponent)
    },
    {
        path: 'reset-password',
        title: 'Reset Password',
        loadComponent: () => import('./app/pages/auth/reset-password/reset-password.component').then((module) => module.ResetPasswordComponent)
    },
    {
        path: 'home',
        component: AppLayout,
        canActivate: [authGuard],
        canActivateChild: [permissionsGuard],
        children: [
            { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
            { path: 'dashboard', loadChildren: () => import('./app/features/dashboard/dashboard.routes').then((module) => module.default) },
            { path: 'profile', title: 'Profile', loadComponent: () => import('./app/features/profile/components/profile/profile.component').then((module) => module.ProfileComponent) },
            { path: 'users', loadChildren: () => import('./app/features/users/users.routes').then((module) => module.default) },
            { path: 'user-roles', loadChildren: () => import('./app/features/user-roles/user-roles.routes').then((module) => module.default) },
            { path: 'members', loadChildren: () => import('./app/features/members/members.routes').then((module) => module.default) },
            { path: 'payments', loadChildren: () => import('./app/features/payments/payments.routes').then((module) => module.default) },
            { path: 'events', title: 'Events Calendar', loadComponent: () => import('./app/features/events/events.component').then((module) => module.EventsComponent) },
            { path: 'fee-types', loadChildren: () => import('./app/features/fee-types/fee-types.routes').then((module) => module.default) }
        ]
    },
    { path: 'notfound', component: Notfound },
    { path: '**', redirectTo: '/notfound' }
];
