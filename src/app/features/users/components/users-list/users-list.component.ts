import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule, type TablePageEvent } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { User } from '../../models/users.model';
import { UsersService } from '../../services/users.service';

@Component({
    selector: 'app-users-list',
    imports: [DatePipe, RouterLink, ButtonModule, ConfirmDialogModule, TableModule, TagModule],
    providers: [ConfirmationService],
    templateUrl: './users-list.component.html',
    styleUrl: './users-list.component.scss'
})
export class UsersListComponent {
    private readonly api = inject(UsersService);
    private readonly alerts = inject(AlertMessageService);
    private readonly confirmation = inject(ConfirmationService);
    private readonly destroyRef = inject(DestroyRef);

    readonly users = signal<User[]>([]);
    readonly loading = signal(false);
    readonly loadFailed = signal(false);
    readonly deleting = signal(false);
    readonly first = signal(0);
    readonly pageSize = signal(10);
    readonly total = signal(0);

    constructor() {
        this.load();
    }

    load(): void {
        if (this.loading()) return;
        this.loading.set(true);
        this.loadFailed.set(false);
        const page = Math.floor(this.first() / this.pageSize()) + 1;
        this.api.getPage(page, this.pageSize()).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: ({ data, pagination }) => {
                this.users.set(data);
                this.total.set(pagination.total);
            },
            error: (error: unknown) => {
                this.loadFailed.set(true);
                this.alerts.reportError(error, 'Failed to load users.');
            }
        });
    }

    changePage(event: TablePageEvent): void {
        if (this.loading() || this.deleting()) return;
        this.first.set(event.first);
        this.pageSize.set(event.rows);
        this.load();
    }

    initials(name: string): string {
        return name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0] ?? '').join('').toUpperCase() || '?';
    }

    confirmDelete(user: User): void {
        if (this.deleting()) return;
        this.confirmation.confirm({
            header: 'Delete User',
            message: `Delete "${user.name}" (@${user.username})?`,
            icon: 'pi pi-exclamation-triangle',
            defaultFocus: 'reject',
            rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
            acceptButtonProps: { label: 'Delete', severity: 'danger' },
            accept: () => this.deleteUser(user.id)
        });
    }

    private deleteUser(id: number): void {
        if (this.deleting()) return;
        this.deleting.set(true);
        this.api.delete(id).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.deleting.set(false))
        ).subscribe({
            next: (response) => {
                if (this.users().length === 1 && this.first() > 0) {
                    this.first.set(this.first() - this.pageSize());
                }
                this.load();
                this.alerts.success(response.message);
            },
            error: (error: unknown) => this.alerts.reportError(error, 'Failed to delete user.')
        });
    }
}
