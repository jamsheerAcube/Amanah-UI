import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { FeeType } from '../../models/fee-types.model';
import { FeeTypesService } from '../../services/fee-types.service';

@Component({
    selector: 'app-fee-types-list',
    imports: [ButtonModule, ConfirmDialogModule, DialogModule, TableModule, TagModule],
    providers: [ConfirmationService],
    templateUrl: './fee-types-list.component.html'
})
export class FeeTypesListComponent {
    private readonly api = inject(FeeTypesService);
    private readonly router = inject(Router);
    private readonly alerts = inject(AlertMessageService);
    private readonly confirmation = inject(ConfirmationService);
    private readonly destroyRef = inject(DestroyRef);

    readonly records = signal<FeeType[]>([]);
    readonly loading = signal(false);
    readonly deleting = signal(false);
    readonly loadError = signal(false);
    viewed: FeeType | null = null;

    constructor() {
        this.load();
    }

    load(): void {
        if (this.loading()) return;
        this.loading.set(true);
        this.loadError.set(false);
        this.api
            .getAll()
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => this.loading.set(false))
            )
            .subscribe({
                next: (records) => {
                    this.records.set(records);
                },
                error: (error: unknown) => {
                    this.loadError.set(true);
                    this.alerts.reportError(error, 'Failed to load fee types.');
                }
            });
    }

    openForm(id?: number): void {
        const commands = id === undefined ? ['/home/fee-types', 'add'] : ['/home/fee-types', id, 'edit'];
        void this.router.navigate(commands);
    }

    confirmDelete(fee: FeeType): void {
        if (this.deleting()) return;
        this.confirmation.confirm({
            header: 'Delete fee type',
            message: `Delete "${fee.name}" (${fee.code})?`,
            icon: 'pi pi-exclamation-triangle',
            rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
            acceptButtonProps: { label: 'Delete', severity: 'danger' },
            defaultFocus: 'reject',
            accept: () => {
                this.deleting.set(true);
                this.api
                    .delete(fee.id)
                    .pipe(
                        takeUntilDestroyed(this.destroyRef),
                        finalize(() => this.deleting.set(false))
                    )
                    .subscribe({
                        next: () => {
                            this.alerts.success('Fee type deleted successfully.');
                            this.load();
                        },
                        error: (error: Error) => this.alerts.reportError(error, error.message || 'Failed to delete fee type.')
                    });
            }
        });
    }
}
