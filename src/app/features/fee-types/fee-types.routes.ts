import { Routes } from '@angular/router';

const loadForm = () => import('./components/fee-types-form/fee-types-form.component').then((module) => module.FeeTypesFormComponent);

export default [
    { path: '', pathMatch: 'full', title: 'Fee Types', loadComponent: () => import('./components/fee-types-list/fee-types-list.component').then((module) => module.FeeTypesListComponent) },
    { path: 'add', title: 'Add Fee Type', loadComponent: loadForm },
    { path: ':id/edit', title: 'Edit Fee Type', loadComponent: loadForm }
] satisfies Routes;
