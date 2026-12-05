import { Routes } from '@angular/router';

const loadUserForm = () => import('./components/users-form/users-form.component').then((module) => module.UsersFormComponent);

export default [
    { path: '', pathMatch: 'full', title: 'Users', loadComponent: () => import('./components/users-list/users-list.component').then((module) => module.UsersListComponent) },
    { path: 'create', title: 'Add User', loadComponent: loadUserForm },
    { path: 'edit/:id', title: 'Edit User', loadComponent: loadUserForm },
    { path: 'view/:id', title: 'View User', data: { readonly: true }, loadComponent: loadUserForm }
] satisfies Routes;
