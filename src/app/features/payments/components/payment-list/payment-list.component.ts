import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { PaymentsService } from '../../payments.service';

@Component({
    selector: 'app-payment-list',
    imports: [CurrencyPipe, DatePipe, RouterLink, ButtonModule, TableModule],
    templateUrl: './payment-list.component.html'
})
export class PaymentListComponent {
    private readonly payments = inject(PaymentsService);
    private readonly requests = new Subject<void>();
    readonly first = signal(0);
    readonly pageSize = signal(10);
    readonly total = signal(0);

    readonly state = toSignal(this.requests.pipe(
        startWith(undefined),
        switchMap(() => this.payments.getPage(Math.floor(this.first() / this.pageSize()) + 1, this.pageSize()).pipe(
            switchMap(page => {
                const { currentPage, totalPages, pageSize } = page.pagination;
                const lastPage = Math.max(1, totalPages);
                return currentPage > lastPage ? this.payments.getPage(lastPage, pageSize) : of(page);
            }),
            map(page => {
                const { totalRecords, currentPage, pageSize } = page.pagination;
                this.total.set(totalRecords);
                this.pageSize.set(pageSize);
                this.first.set((Math.max(1, currentPage) - 1) * pageSize);
                return { status: 'ready' as const, records: page.data };
            }),
            catchError(() => of({ status: 'error' as const, records: [] })),
            startWith({ status: 'loading' as const, records: [] })
        ))
    ), { requireSync: true });

    load() {
        this.requests.next();
    }

    changePage(first: number, rows: number) {
        this.first.set(rows === this.pageSize() ? first : 0);
        this.pageSize.set(rows);
        this.load();
    }
}
