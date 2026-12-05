import { CurrencyPipe, DatePipe, NgTemplateOutlet, formatDate } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Subject, catchError, finalize, map, of, startWith, switchMap } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { FeeTransaction, PaymentMethod } from '../../../members/models/member-transactions.model';
import { MemberInformationComponent } from '../../../members/components/member-information/member-information.component';
import { MemberListItem } from '../../../members/models/members.model';
import { MemberTransactionsService } from '../../../members/services/member-transactions.service';
import { MembersService } from '../../../members/services/members.service';

@Component({
    selector: 'app-payment-create',
    imports: [CurrencyPipe, DatePipe, NgTemplateOutlet, FormsModule, ReactiveFormsModule, RouterLink, AutoCompleteModule, ButtonModule, DatePickerModule, DialogModule, InputNumberModule, InputTextModule, SelectModule, TableModule, TagModule, MemberInformationComponent],
    templateUrl: './payment-create.component.html',
    styleUrl: '../../payment-panel.css'
})
export class PaymentCreateComponent {
    private readonly members = inject(MembersService);
    private readonly transactions = inject(MemberTransactionsService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly search = new Subject<string>();
    private readonly fb = inject(FormBuilder);

    readonly today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
    readonly maxDate = new Date(`${this.today}T00:00:00`);
    readonly saving = signal(false);
    readonly generating = signal(false);
    readonly methods: PaymentMethod[] = ['Cash', 'UPI', 'Bank Transfer'];

    readonly member = this.fb.control<MemberListItem | null>(null);
    readonly paymentVisible = signal(false);
    readonly selected = signal<FeeTransaction | null>(null);
    readonly year = signal<number | null>(null);
    private readonly reload = new Subject<void>();
    readonly severity = { Paid: 'success', Pending: 'warn', Partial: 'info', Overdue: 'danger' } as const;

    readonly form = this.fb.group({
        amount: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
        paymentDate: this.fb.control<Date | null>(this.maxDate, Validators.required),
        paymentMethod: this.fb.nonNullable.control<PaymentMethod>('Cash', Validators.required),
        referenceNumber: this.fb.nonNullable.control('', Validators.maxLength(100))
    });

    readonly memberOptions = toSignal(this.search.pipe(
        switchMap(query => this.members.getAll(1, 25, query.trim()).pipe(
            map(page => page.data.map(member => ({ ...member, label: `${member.name} (${member.member_id ?? member.id})` }))),
            catchError(() => of([]))
        ))
    ), { initialValue: [] });

    readonly ledger = toSignal(this.member.valueChanges.pipe(
        switchMap(member => {
            this.selected.set(null);
            this.year.set(null);
            if (!member?.id) return of({ status: 'idle' as const, member: null });

            return this.reload.pipe(
                startWith(undefined),
                switchMap(() => this.transactions.get(String(member.id), this.year()?.toString() ?? null, this.today, member.createdAt).pipe(
                    map(data => ({
                        status: 'ready' as const,
                        member,
                        data,
                        monthly: data.transactions.filter(fee => fee.frequency === 'Monthly'),
                        yearly: data.transactions.filter(fee => fee.frequency === 'Yearly'),
                        years: data.years.map(year => ({ year, label: `${year}–${year + 1}` }))
                    })),
                    catchError(() => of({ status: 'error' as const, member })),
                    startWith({ status: 'loading' as const, member })
                ))
            );
        })
    ), { initialValue: { status: 'idle' as const, member: null } });

    statusSeverity(fee: FeeTransaction) {
        return this.severity[fee.status];
    }

    changeYear(year: number) {
        this.selected.set(null);
        this.year.set(year);
        this.reload.next();
    }

    openPayment(fee: FeeTransaction) {
        if (this.selected()) return;
        this.form.reset({ paymentDate: this.maxDate });
        this.selected.set(fee);
        this.paymentVisible.set(true);
    }

    closePayment() {
        if (!this.saving()) this.paymentVisible.set(false);
    }

    searchMembers(query: string) {
        this.search.next(query);
    }

    retryTransactions() {
        this.reload.next();
    }

    generateTransactions() {
        const state = this.ledger();
        if (this.generating() || this.saving() || state.status !== 'ready' ||
            state.data.transactions.length || state.data.year !== state.data.years[0]) return;

        this.generating.set(true);
        this.member.disable({ emitEvent: false });
        this.transactions.generate(String(state.member.id), String(state.data.year), this.today, state.member.createdAt).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.member.enable({ emitEvent: false });
                this.generating.set(false);
            })
        ).subscribe({
            next: () => {
                this.alerts.success('Transactions generated successfully.');
                this.reload.next();
            },
            error: () => {
                // API errors are displayed by the HTTP response interceptor.
            }
        });
    }

    save() {
        this.form.markAllAsTouched();
        const state = this.ledger();
        const transaction = this.selected();
        const { amount, paymentDate, paymentMethod, referenceNumber } = this.form.getRawValue();
        if (this.saving() || this.form.invalid || state.status !== 'ready' || !transaction || amount === null ||
            amount > transaction.outstanding || !paymentDate || paymentDate > this.maxDate) return;

        this.saving.set(true);
        this.member.disable({ emitEvent: false });
        this.transactions.record({
            memberId: Number(state.member.id),
            transactionId: transaction.id,
            amount,
            paymentDate: formatDate(paymentDate, 'yyyy-MM-dd', 'en-US'),
            paymentMethod,
            referenceNumber: referenceNumber.trim()
        }).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.member.enable({ emitEvent: false });
                this.saving.set(false);
            })
        ).subscribe({
            next: () => {
                this.alerts.success('Payment recorded successfully.');
                this.paymentVisible.set(false);
                this.reload.next();
            },
            error: () => {}
        });
    }
}
