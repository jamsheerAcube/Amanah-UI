import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, catchError, map, of, startWith, switchMap } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PaymentsService } from '../../../payments/payments.service';
import { MembersService } from '../../services/members.service';
import { MemberInformationComponent } from '../member-information/member-information.component';

@Component({
    selector: 'app-member-transactions',
    imports: [MemberInformationComponent, CurrencyPipe, DatePipe, RouterLink, ButtonModule, TableModule],
    templateUrl: './member-transactions.component.html'
})
export class MemberTransactionsComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly members = inject(MembersService);

    private readonly payments = inject(PaymentsService);
    private readonly requests = new Subject<void>();

    readonly state = toSignal(this.route.paramMap.pipe(
        switchMap(params => {
            const id = params.get('memberId');
            if (!id) return of({ status: 'error' as const });

            return this.members.getById(encodeURIComponent(id)).pipe(
                map(member => ({ status: 'ready' as const, member })),
                catchError(() => of({ status: 'error' as const })),
                startWith({ status: 'loading' as const })
            );
        })
    ), { initialValue: { status: 'loading' as const } });

    readonly history = toSignal(toObservable(this.state).pipe(
        switchMap(state => {
            if (state.status !== 'ready') return of({ status: 'loading' as const, records: [] });

            return this.requests.pipe(
                startWith(undefined),
                switchMap(() => this.payments.getMemberPayments(Number(state.member.id), state.member.member_id).pipe(
                    map(records => ({ status: 'ready' as const, records })),
                    catchError(() => of({ status: 'error' as const, records: [] })),
                    startWith({ status: 'loading' as const, records: [] })
                ))
            );
        })
    ), { initialValue: { status: 'loading' as const, records: [] } });

    loadPayments() {
        this.requests.next();
    }
}
