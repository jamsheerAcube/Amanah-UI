export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer';

export interface FeeTransaction {
    id: number;
    feeTypeId: number;
    feeTypeName: string;
    frequency: 'Monthly' | 'Yearly';
    periodStart: string;
    periodEnd: string;
    expected: number;
    paid: number;
    outstanding: number;
    status: 'Paid' | 'Pending' | 'Partial' | 'Overdue';
    lastPaymentDate: string | null;
}

export interface PaymentRecord {
    id: number;
    feeTypeName: string;
    periodStart: string;
    periodEnd: string;
    amount: number;
    paymentDate: string;
    method: PaymentMethod;
    reference: string | null;
}

export interface MemberTransactions {
    year: number;
    years: number[];
    transactions: FeeTransaction[];
    history: PaymentRecord[] | null;
    summary: { expected: number; paid: number; outstanding: number };
}

export interface TransactionsResponse {
    data: {
        financialYear: string;
        summary: { totalAmount: number; paidAmount: number; balanceAmount: number };
        transactions: {
            id: number;
            fee_type_id: number;
            fee_type_name: string;
            period_type: FeeTransaction['frequency'];
            period_year: number;
            period_month: number | null;
            amount_due: number | string;
            amount_paid: number | string;
            balance_amount: number | string;
            payment_status: FeeTransaction['status'];
        }[];
    };
}

export interface RecordPaymentRequest {
    memberId: number;
    transactionId: number;
    amount: number;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    referenceNumber: string;
}
