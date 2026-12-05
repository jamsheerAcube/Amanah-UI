export interface Summary {
    totalMembers: number;
    activeMembers: number;
    totalCollection: number;
    pendingAmount: number;
    totalTransactions: number;
}

export interface FeeOverview {
    monthlyCollection: number;
    yearlyCollection: number;
    totalCollection: number;
    monthlyOutstanding: number;
    yearlyOutstanding: number;
    totalOutstanding: number;
}

export interface CollectionAnalytics {
    financialYear: string;
    totalCollection: number;
    collections: {
        month: string;
        monthNumber: number;
        totalCollection: number;
        monthlyCollection: number;
        yearlyCollection: number;
        paymentCount: number;
    }[];
}

export type CollectionComparisonPeriod = 'monthly' | 'yearly';

export interface CollectionComparisonRecord {
    period_label: string | null;
    period_year?: number | null;
    period_month?: number | null;
    received_amount: number | string;
    pending_amount: number | string;
}

export interface DashboardTransaction {
    payment_id: number;
    transaction_id: number;
    member_id: number;
    member_name: string | null;
    fee_type: string | null;
    amount: string | number;
    payment_method: string;
    payment_date: string;
    reference_number: string | null;
    financial_year: string;
    period_type: 'Monthly' | 'Yearly';
    period_key: string;
    status: 'Paid' | 'Partial' | 'Pending' | 'Overdue';
}

export interface PaymentMethodStatistic {
    payment_method: string;
    total_amount: number | string;
    total_transactions: number;
}

interface MemberTransaction {
    memberName: string;
    memberId: string | null;
    feeType: string | null;
}

export interface RecentPayment extends MemberTransaction {
    id: number;
    paymentDate: string;
    amount: number;
    paymentMethod: string;
    paymentStatus: string;
}

export interface PendingTransaction extends MemberTransaction {
    id: number;
    totalFee: number;
    paidAmount: number;
    remainingBalance: number;
}
