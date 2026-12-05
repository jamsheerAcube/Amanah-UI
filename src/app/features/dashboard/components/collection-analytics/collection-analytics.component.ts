import { DOCUMENT, CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ChartModule } from 'primeng/chart';
import { SelectModule } from 'primeng/select';
import { tap } from 'rxjs';
import { LayoutService } from '@/app/layout/service/layout.service';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

@Component({
    selector: 'app-collection-analytics',
    imports: [ChartModule, CurrencyPipe, DecimalPipe, DashboardPanelComponent, FormsModule, SelectModule],
    templateUrl: './collection-analytics.component.html'
})
export class CollectionAnalyticsComponent {
    private readonly dashboard = inject(DashboardService);
    private readonly layout = inject(LayoutService);
    private readonly document = inject(DOCUMENT);

    readonly year = signal<string | undefined>(undefined);
    readonly years = signal<string[]>([]);
    readonly section = dashboardSection(
        year => this.dashboard.getCollections(year).pipe(tap(data => {
            if (this.years().length) return;
            const startYear = Number(data.financialYear.slice(0, 4));
            this.years.set(Array.from({ length: 5 }, (_, index) => `${startYear - index}-${startYear - index + 1}`));
        })),
        toObservable(this.year)
    );

    readonly hasCollections = computed(() => {
        const result = this.section.state();
        return result.status === 'ready' && result.data.collections.some(month => month.paymentCount > 0 || month.totalCollection !== 0);
    });

    readonly chartData = computed(() => {
        const result = this.section.state();
        if (result.status !== 'ready') return null;
        this.layout.getPrimary();
        this.layout.isDarkTheme();
        const primary = this.document.defaultView?.getComputedStyle(this.document.documentElement).getPropertyValue('--primary-color').trim();
        return {
            labels: result.data.collections.map(month => month.month.slice(0, 3)),
            datasets: [
                { label: 'Monthly fees', data: result.data.collections.map(month => month.monthlyCollection), backgroundColor: primary || '#059669', borderRadius: 4 },
                { label: 'Yearly fees', data: result.data.collections.map(month => month.yearlyCollection), backgroundColor: '#6366f1', borderRadius: 4 }
            ]
        };
    });

    readonly chartOptions = computed(() => {
        const dark = this.layout.isDarkTheme();
        const color = dark ? '#e2e8f0' : '#334155';
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color } } },
            scales: {
                x: { ticks: { color }, grid: { display: false } },
                y: { beginAtZero: true, ticks: { color }, grid: { color: dark ? '#334155' : '#e2e8f0' } }
            }
        };
    });
}
