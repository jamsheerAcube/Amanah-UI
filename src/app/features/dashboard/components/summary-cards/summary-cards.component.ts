import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-summary-cards',
    imports: [DashboardPanelComponent, CurrencyPipe, DecimalPipe],
    templateUrl: './summary-cards.component.html',
    styleUrl: './summary-cards.component.css'
})
export class SummaryCardsComponent {
    private readonly dashboard = inject(DashboardService);
    readonly section = dashboardSection(() => this.dashboard.getSummary());
    readonly metrics = [
        { label: 'Total Members', key: 'totalMembers', currency: false, icon: 'pi pi-users' },
        { label: 'Active Members', key: 'activeMembers', currency: false, icon: 'pi pi-user-plus' },
        { label: 'Total Collection', key: 'totalCollection', currency: true, icon: 'pi pi-wallet' },
        { label: 'Pending Amount', key: 'pendingAmount', currency: true, icon: 'pi pi-clock' },
    ] as const;
}
