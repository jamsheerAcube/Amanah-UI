import { Component } from '@angular/core';
import { SummaryCardsComponent } from './components/summary-cards/summary-cards.component';
import { FeeCollectionOverviewComponent } from './components/fee-collection-overview/fee-collection-overview.component';
import { CollectionAnalyticsComponent } from './components/collection-analytics/collection-analytics.component';
import { CollectionComparisonChartComponent } from './components/collection-comparison-chart/collection-comparison-chart.component';
import { TransactionOverviewComponent } from './components/transaction-overview/transaction-overview.component';
import { PaymentMethodStatisticsComponent } from './components/payment-method-statistics/payment-method-statistics.component';
import { PendingTransactionsComponent } from './components/pending-transactions/pending-transactions.component';
import { RecentPaymentsComponent } from './components/recent-payments/recent-payments.component';

@Component({
    selector: 'app-dashboard',
    imports: [SummaryCardsComponent,

        //    FeeCollectionOverviewComponent, 
        CollectionAnalyticsComponent,
        CollectionComparisonChartComponent,
        TransactionOverviewComponent,
        PaymentMethodStatisticsComponent,
        // PendingTransactionsComponent,
        //  RecentPaymentsComponent


    ],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent { }
