import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, expand, map, of, reduce, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

interface PaymentListItem {
    id: number;
    memberId: string | null;
    memberName: string;
    transactionId: number;
    amount: number | string;
    paymentDate: string;
    paymentMethod: string;
    referenceNumber: string | null;
}

interface PaymentsPage {
    data: PaymentListItem[];
    pagination: {
        totalRecords: number;
        currentPage: number;
        pageSize: number;
        totalPages: number;
    };
}

export interface PaymentDetails {
    paymentId: number;
    invoiceNumber?: string | null;
    invoiceDate?: string | null;
    receiptNumber?: string | null;
    organization?: {
        name?: string | null;
        address?: string | null;
        email?: string | null;
        phone?: string | null;
    } | null;
    member: {
        memberId: string | null;
        memberName: string;
        phone: string | null;
        email?: string | null;
        className?: string | null;
        section?: string | null;
        address: string | null;
    };
    transaction: {
        transactionId: number;
        feeType: string | null;
        periodType: 'Monthly' | 'Yearly';
        financialYear: string;
        periodMonth: string | null;
        periodYear: number;
        periodKey: string;
        totalAmount: number;
        feeAmount?: number | string | null;
        discount?: number | string | null;
        tax?: number | string | null;
        previouslyPaid: number;
        currentPayment: number;
        totalPaid: number;
        balanceAmount: number;
        status: string;
    };
    payment: {
        paymentDate: string;
        paymentMethod: string;
        amount: number;
        paymentType: 'Full' | 'Partial';
        status?: string | null;
        referenceNumber: string | null;
        notes: string | null;
    };
}

@Injectable({ providedIn: 'root' })
export class PaymentsService {
    private readonly http = inject(HttpClient);

    getById(id: number) {
        return this.http.get<{ data: PaymentDetails }>(`${environment.apiBaseUrl}/payments/${id}`).pipe(
            map(response => response.data)
        );
    }

    getPage(page: number, pageSize: number) {
        return this.http.get<PaymentsPage>(`${environment.apiBaseUrl}/payments`, { params: { page, pageSize } });
    }

    getMemberPayments(memberRecordId: number, memberCode: string | null) {
        const pageSize = 100;
        const loadPage = (page: number) => this.http.get<PaymentsPage & { memberRecordId?: number }>(
            `${environment.apiBaseUrl}/payments`,
            { params: { memberId: memberRecordId, page, pageSize } }
        );

        return loadPage(1).pipe(
            switchMap(first => {
                const scoped = first.memberRecordId === memberRecordId;
                if (!scoped && !memberCode) throw new Error('Member code is required to filter payments.');

                return of(first).pipe(
                    expand(result => result.pagination.currentPage < result.pagination.totalPages
                        ? loadPage(result.pagination.currentPage + 1)
                        : EMPTY),
                    reduce((records, result) => {
                        const responseIsScoped = result.memberRecordId === memberRecordId;
                        for (const payment of result.data) {
                            if (memberCode ? payment.memberId === memberCode : responseIsScoped) {
                                records.set(payment.id, payment);
                            }
                        }
                        return records;
                    }, new Map<number, PaymentListItem>()),
                    map(records => [...records.values()])
                );
            })
        );
    }
}
