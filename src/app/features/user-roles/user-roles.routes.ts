import type { Routes } from '@angular/router';

const loadForm = () => import('./user-role-form.component').then(module => module.UserRoleFormComponent);

export default [
    { path: '', pathMatch: 'full', title: 'User Roles', loadComponent: () => import('./user-role.component').then(module => module.UserRoleComponent) },
    { path: 'create', title: 'Add Role', loadComponent: loadForm },
    { path: 'edit/:id', title: 'Edit Role', loadComponent: loadForm },
    { path: 'view/:id', title: 'View Role', data: { readonly: true }, loadComponent: loadForm }
] satisfies Routes;
