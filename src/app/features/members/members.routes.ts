import { Routes } from '@angular/router';

const loadMemberForm = () => import('./components/members-form/members-form.component').then((module) => module.MembersFormComponent);

const loadTransactions = () => import('./components/member-transactions/member-transactions.component').then((module) => module.MemberTransactionsComponent);

export default [
    { path: ':memberId/transactions', title: 'Member Transactions', loadComponent: loadTransactions },
    { path: '', pathMatch: 'full', title: 'Members', loadComponent: () => import('./components/members-list/members-list.component').then((module) => module.MembersListComponent) },
    { path: 'add', title: 'Add Member', data: { actionPermission: 'MEMBERS_CREATE' }, loadComponent: loadMemberForm },
    { path: ':id/edit', title: 'Edit Member', data: { actionPermission: 'MEMBERS_EDIT' }, loadComponent: loadMemberForm }
] satisfies Routes;
