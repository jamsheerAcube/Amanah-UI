import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule, type TablePageEvent } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { EMPTY, Subject, catchError, finalize, switchMap } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { RolePermissionDialogComponent } from './role-permission-dialog.component';
import type { UserRole } from './user-role.models';
import { UserRoleService } from './user-role.service';

@Component({
    selector: 'app-user-role',
    imports: [RouterLink, ButtonModule, ConfirmDialogModule, TableModule, TagModule, RolePermissionDialogComponent],
    providers: [ConfirmationService],
    templateUrl: './user-role.component.html'
})
export class UserRoleComponent {
    private readonly service = inject(UserRoleService);
    private readonly alerts = inject(AlertMessageService);
    private readonly confirmation = inject(ConfirmationService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly pageRequests = new Subject<{ page: number; pageSize: number }>();

    readonly roles = signal<UserRole[]>([]);
    readonly loadFailed = signal(false);
    readonly first = signal(0);
    readonly pageSize = signal(10);
    readonly total = signal(0);
    readonly loading = signal(false);
    readonly deleting = signal(false);
    readonly selectedRole = signal<UserRole | null>(null);

    constructor() {
        this.pageRequests.pipe(
            switchMap(({ page, pageSize }) => {
                this.loadFailed.set(false);
                this.loading.set(true);
                return this.service.list(page, pageSize).pipe(
                    catchError(error => {
                        this.loadFailed.set(true);
                        this.alerts.reportError(error, 'Could not load user roles.');
                        return EMPTY;
                    }),
                    finalize(() => this.loading.set(false))
                );
            }),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(({ data, pagination }) => {
            this.total.set(pagination.total);
            this.pageSize.set(pagination.pageSize);
            const lastPage = Math.max(1, pagination.totalPages);
            if (pagination.page > lastPage) {
                this.first.set((lastPage - 1) * pagination.pageSize);
                this.load();
                return;
            }
            this.first.set((pagination.page - 1) * pagination.pageSize);
            this.roles.set(data);
        });
        this.load();
    }

    load(): void {
        this.pageRequests.next({ page: Math.floor(this.first() / this.pageSize()) + 1, pageSize: this.pageSize() });
    }

    changePage(event: TablePageEvent): void {
        if (event.first === this.first() && event.rows === this.pageSize()) return;
        this.first.set(event.first);
        this.pageSize.set(event.rows);
        this.load();
    }

    confirmDelete(role: UserRole): void {
        this.confirmation.confirm({
            header: 'Delete Role',
            message: `Delete "${role.name}" and its permission assignments?`,
            icon: 'pi pi-exclamation-triangle',
            defaultFocus: 'reject',
            rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
            acceptButtonProps: { label: 'Delete', severity: 'danger' },
            accept: () => this.deleteRole(role.id)
        });
    }

    private deleteRole(id: number): void {
        if (this.deleting()) return;
        this.deleting.set(true);
        this.service.delete(id).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.deleting.set(false))
        ).subscribe({
            next: response => {
                this.alerts.success(response.message ?? 'Role deleted.');
                this.load();
            },
            error: error => this.alerts.reportError(error, 'Could not delete the role.')
        });
    }
}
