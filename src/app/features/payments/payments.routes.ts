import { Routes } from '@angular/router';

export default [
    { path: '', pathMatch: 'full', title: 'Payments', loadComponent: () => import('./components/payment-list/payment-list.component').then(m => m.PaymentListComponent) },
    { path: 'create', title: 'Create Payment', loadComponent: () => import('./components/payment-create/payment-create.component').then(m => m.PaymentCreateComponent) },
    { path: ':id', title: 'Payment Details', loadComponent: () => import('./components/payment-details/payment-details.component').then(m => m.PaymentDetailsComponent) }
] satisfies Routes;
