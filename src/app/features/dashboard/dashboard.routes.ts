import { Routes } from '@angular/router';

export default [
    { path: '', pathMatch: 'full', title: 'Dashboard', loadComponent: () => import('./dashboard.component').then(m => m.DashboardComponent) }
] satisfies Routes;
