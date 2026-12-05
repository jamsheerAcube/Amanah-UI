import { CurrencyPipe, DecimalPipe, DOCUMENT } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ChartModule } from 'primeng/chart';
import { LayoutService } from '@/app/layout/service/layout.service';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-payment-method-statistics',
    imports: [CurrencyPipe, DecimalPipe, ChartModule, DashboardPanelComponent],
    templateUrl: './payment-method-statistics.component.html'
})
export class PaymentMethodStatisticsComponent {
    private readonly dashboard = inject(DashboardService);
    private readonly document = inject(DOCUMENT);
    private readonly layout = inject(LayoutService);
    readonly section = dashboardSection(() => this.dashboard.getPaymentMethods());
    readonly chartOptions = { responsive: true, maintainAspectRatio: false, cutout: '78%', plugins: { legend: { display: false } } };

    readonly methods = computed(() => {
        const result = this.section.state();
        if (result.status !== 'ready') return [];

        this.layout.getPrimary();
        const shade = this.layout.isDarkTheme() ? 400 : 500;
        const theme = this.document.defaultView?.getComputedStyle(this.document.documentElement);
        const colors = [
            theme?.getPropertyValue('--primary-color').trim() || '#059669',
            theme?.getPropertyValue(`--p-indigo-${shade}`).trim() || '#6366f1',
            theme?.getPropertyValue(`--p-amber-${shade}`).trim() || '#d97706'
        ];
        return result.data.map((method, index) => ({ ...method, color: colors[index % colors.length] }));
    });

    readonly chartData = computed(() => {
        const methods = this.methods();
        const amounts = methods.map(method => Number(method.total_amount));
        if (!amounts.some(amount => amount > 0)) return null;
        return {
            labels: methods.map(method => method.payment_method),
            datasets: [{ data: amounts, backgroundColor: methods.map(method => method.color), borderWidth: 0 }]
        };
    });
}
