import { CurrencyPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { EMPTY, Subject, catchError, finalize, of, switchMap, timer } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { PermissionService } from '@/app/core/services/permission.service';
import { MemberDetail, MemberListItem } from '../../models/members.model';
import { MembersService } from '../../services/members.service';

const addMemberPath = '/home/members/add';

@Component({
    selector: 'app-members-list',
    imports: [CurrencyPipe, RouterLink, ButtonModule, ConfirmDialogModule, DialogModule, InputTextModule, TableModule, TagModule],
    providers: [ConfirmationService],
    templateUrl: './members-list.component.html',
    styleUrl: './members-list.component.scss'
})
export class MembersListComponent {
    private readonly router = inject(Router);
    private readonly api = inject(MembersService);
    private readonly alerts = inject(AlertMessageService);
    private readonly permissions = inject(PermissionService);
    private readonly confirmation = inject(ConfirmationService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly requests = new Subject<number>();
    readonly search = signal('');
    readonly first = signal(0);
    readonly pageSize = signal(10);
    readonly totalRecords = signal(0);
    readonly records = signal<MemberListItem[]>([]);

    readonly dialog = signal<MemberDetail | null>(null);
    readonly loading = signal(false);
    readonly loadFailed = signal(false);
    readonly actionPending = signal(false);
    readonly canAddMember = computed(() => this.permissions.hasActionPermission('MEMBERS_CREATE'));
    readonly canEditMember = computed(() => this.permissions.hasActionPermission('MEMBERS_EDIT'));
    readonly canViewMember = computed(() => this.permissions.hasActionPermission('MEMBERS_VIEW'));
    readonly canDeleteMember = computed(() => this.permissions.hasActionPermission('MEMBERS_DELETE'));

    constructor() {
        this.requests
            .pipe(
                switchMap((delay) => {
                    this.loading.set(true);
                    const page = Math.floor(this.first() / this.pageSize()) + 1;
                    const pageSize = this.pageSize();
                    const search = this.search();
                    return (delay ? timer(delay) : of(0)).pipe(
                        switchMap(() => this.api.getAll(page, pageSize, search)),
                        catchError((error: unknown) => {
                            this.records.set([]);
                            this.loadFailed.set(true);
                            this.alerts.reportError(error, 'Failed to load members.');
                            return EMPTY;
                        }),
                        finalize(() => this.loading.set(false))
                    );
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe((response) => {
                const lastPage = Math.max(response.totalPages, 1);
                if (response.page > lastPage) {
                    this.first.set((lastPage - 1) * response.pageSize);
                    this.load();
                    return;
                }

                this.totalRecords.set(response.total);
                this.records.set(response.data);
            });
        this.load();
    }

    load(delay = 0): void {
        this.loadFailed.set(false);
        this.requests.next(delay);
    }

    searchMembers(value: string): void {
        const keyword = value.trim();
        if (keyword === this.search()) return;

        this.search.set(keyword);
        this.first.set(0);
        this.load(keyword ? 300 : 0);
    }

    changePage(first: number, rows: number): void {
        this.first.set(rows === this.pageSize() ? first : 0);
        this.pageSize.set(rows);
        this.load();
    }

    addMember(): void {
        if (!this.canAddMember() || this.actionPending()) return;
        void this.router.navigateByUrl(addMemberPath);
    }

    editMember(member: MemberListItem): void {
        if (!this.canEditMember() || this.actionPending()) return;
        void this.router.navigate(['/home/members', member.id, 'edit']);
    }

    viewMember(member: MemberListItem): void {
        if (!this.canViewMember() || this.actionPending()) return;
        this.actionPending.set(true);
        this.api
            .getById(member.id)
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => this.actionPending.set(false))
            )
            .subscribe({
                next: (details) => this.dialog.set(details),
                error: (error: unknown) => this.alerts.reportError(error, 'Failed to load member details.')
            });
    }

    confirmDelete(member: MemberListItem): void {
        if (!this.canDeleteMember() || this.actionPending()) return;
        this.confirmation.confirm({
            header: 'Delete Member',
            message: `Delete "${member.name}" (${member.id})?`,
            icon: 'pi pi-exclamation-triangle',
            rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
            acceptButtonProps: { label: 'Delete', severity: 'danger' },
            defaultFocus: 'reject',
            accept: () => {
                if (!this.canDeleteMember() || this.actionPending()) return;
                this.actionPending.set(true);
                this.api
                    .delete(member.id)
                    .pipe(
                        takeUntilDestroyed(this.destroyRef),
                        finalize(() => this.actionPending.set(false))
                    )
                    .subscribe({
                        next: () => {
                            this.alerts.success('Member deleted successfully.');
                            this.load();
                        },
                        error: (error: unknown) => this.alerts.reportError(error, 'Failed to delete member.')
                    });
            }
        });
    }
}
