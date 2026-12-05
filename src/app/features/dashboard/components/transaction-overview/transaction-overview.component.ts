import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { DashboardTransaction } from '../../dashboard.models';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-transaction-overview',
    imports: [DashboardPanelComponent, CurrencyPipe, DatePipe, TableModule, TagModule],
    templateUrl: './transaction-overview.component.html'
})
export class TransactionOverviewComponent {
    private readonly dashboard = inject(DashboardService);
    readonly section = dashboardSection(() => this.dashboard.getTransactions());
    private readonly statusColors = { Paid: 'success', Partial: 'info', Pending: 'warn', Overdue: 'danger' } as const;

    statusSeverity(status: DashboardTransaction['status']) {
        return this.statusColors[status];
    }
}
