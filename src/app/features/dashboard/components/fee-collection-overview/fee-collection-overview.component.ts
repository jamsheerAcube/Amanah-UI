import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-fee-collection-overview',
    imports: [DashboardPanelComponent, CurrencyPipe],
    templateUrl: './fee-collection-overview.component.html'
})
export class FeeCollectionOverviewComponent {
    private readonly dashboard = inject(DashboardService);
    readonly section = dashboardSection(() => this.dashboard.getFeeOverview());
    readonly rows = [
        { label: 'Monthly Fees', collected: 'monthlyCollection', outstanding: 'monthlyOutstanding' },
        { label: 'Yearly Fees', collected: 'yearlyCollection', outstanding: 'yearlyOutstanding' }
    ] as const;
}
