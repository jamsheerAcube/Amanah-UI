import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { FeeTransaction, TransactionsResponse, MemberTransactions, RecordPaymentRequest } from '../models/member-transactions.model';

function financialYearStart(date: string): number {
    return Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 3 ? 1 : 0);
}

@Injectable({ providedIn: 'root' })
export class MemberTransactionsService {
    private readonly http = inject(HttpClient);

    get(memberId: string, year: string | null, today: string, createdAt: string | null) {
        const { financialYear, years } = this.resolveYear(year, today, createdAt);
        return this.http.get<TransactionsResponse>(`${environment.apiBaseUrl}/transactions/member/${encodeURIComponent(memberId)}`, {
            params: { financialYear }
        }).pipe(map(response => this.toLedger(response, years)));
    }

    generate(memberId: string, year: string | null, today: string, createdAt: string | null) {
        const { financialYear, years } = this.resolveYear(year, today, createdAt);
        return this.http.post<TransactionsResponse>(`${environment.apiBaseUrl}/transactions/generate`, {
            memberId: Number(memberId),
            financialYear
        }).pipe(map(response => this.toLedger(response, years)));
    }

    private resolveYear(year: string | null, today: string, createdAt: string | null) {
        const current = financialYearStart(today);
        const createdYear = createdAt ? financialYearStart(createdAt) : current;
        const earliest = Number.isInteger(createdYear) ? Math.min(createdYear, current) : current;
        const selected = year !== null && /^\d{4}$/.test(year) ? Number(year) : current;
        const start = selected >= earliest && selected <= current ? selected : current;
        const years = Array.from({ length: current - earliest + 1 }, (_, index) => current - index);
        return { financialYear: `${start}-${start + 1}`, years };
    }

    private toLedger({ data }: TransactionsResponse, years: number[]): MemberTransactions {
        return {
            year: Number(data.financialYear.slice(0, 4)),
            years,
            transactions: data.transactions.map((row): FeeTransaction => {
                const month = row.period_month ?? 3;
                const end = row.period_type === 'Monthly'
                    ? new Date(Date.UTC(row.period_year, month, 0))
                    : new Date(Date.UTC(row.period_year + 1, 2, 0));
                return {
                    id: row.id,
                    feeTypeId: row.fee_type_id,
                    feeTypeName: row.fee_type_name,
                    frequency: row.period_type,
                    periodStart: `${row.period_year}-${String(month).padStart(2, '0')}-01`,
                    periodEnd: end.toISOString().slice(0, 10),
                    expected: Number(row.amount_due),
                    paid: Number(row.amount_paid),
                    outstanding: Number(row.balance_amount),
                    status: row.payment_status,
                    lastPaymentDate: null
                };
            }),
            history: null,
            summary: {
                expected: data.summary.totalAmount,
                paid: data.summary.paidAmount,
                outstanding: data.summary.balanceAmount
            }
        };
    }

    record(payment: RecordPaymentRequest) {
        return this.http.post<void>(`${environment.apiBaseUrl}/payments`, payment);
    }
}
