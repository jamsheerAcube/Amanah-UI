import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CollectionAnalytics, CollectionComparisonPeriod, CollectionComparisonRecord, DashboardTransaction, FeeOverview, PaymentMethodStatistic, PendingTransaction, RecentPayment, Summary } from '../dashboard.models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
    private readonly http = inject(HttpClient);
    private readonly endpoint = `${environment.apiBaseUrl}/dashboard`;

    getSummary() { return this.get<Summary>('summary'); }
    getFeeOverview() { return this.get<FeeOverview>('fee-overview'); }
    getCollections(financialYear?: string) {
        return this.get<CollectionAnalytics>('collections', financialYear ? { financialYear } : {});
    }
    getCollectionComparison(period: CollectionComparisonPeriod) {
        return this.get<CollectionComparisonRecord[]>('collection-comparison', { period });
    }
    getTransactions() { return this.get<DashboardTransaction[]>('transactions'); }
    getPaymentMethods() { return this.get<PaymentMethodStatistic[]>('payment-methods'); }
    getRecentPayments() { return this.get<RecentPayment[]>('recent-payments'); }
    getPendingTransactions() { return this.get<PendingTransaction[]>('pending-transactions'); }

    private get<T>(path: string, params: Record<string, string> = {}) {
        return this.http.get<{ data: T }>(`${this.endpoint}/${path}`, { params }).pipe(map(response => response.data));
    }
}
