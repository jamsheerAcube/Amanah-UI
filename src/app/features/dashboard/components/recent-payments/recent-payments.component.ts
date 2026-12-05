import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-recent-payments',
    imports: [CurrencyPipe, DashboardPanelComponent, TableModule, DatePipe, RouterLink, ButtonModule, TagModule],
    templateUrl: './recent-payments.component.html'
})
export class RecentPaymentsComponent {
    private readonly dashboard = inject(DashboardService);
    readonly section = dashboardSection(() => this.dashboard.getRecentPayments());
}
