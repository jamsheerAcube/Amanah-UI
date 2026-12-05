import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-pending-transactions',
    imports: [CurrencyPipe, DashboardPanelComponent, TableModule],
    templateUrl: './pending-transactions.component.html'
})
export class PendingTransactionsComponent {
    private readonly dashboard = inject(DashboardService);
    readonly section = dashboardSection(() => this.dashboard.getPendingTransactions());
}
