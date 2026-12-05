import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import type { ChartData, ChartOptions } from 'chart.js';
import { ChartModule } from 'primeng/chart';
import { SelectButtonModule } from 'primeng/selectbutton';
import { distinctUntilChanged, map } from 'rxjs';
import { LayoutService } from '@/app/layout/service/layout.service';
import { CollectionComparisonPeriod, CollectionComparisonRecord } from '../../dashboard.models';
import { dashboardSection } from '../../dashboard-section';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardPanelComponent } from '../dashboard-panel/dashboard-panel.component';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const axisCurrency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

@Component({
    selector: 'app-collection-comparison-chart',
    imports: [ChartModule, FormsModule, SelectButtonModule, DashboardPanelComponent],
    templateUrl: './collection-comparison-chart.component.html',
    styleUrl: './collection-comparison-chart.component.scss'
})
export class CollectionComparisonChartComponent {
    private readonly dashboard = inject(DashboardService);
    private readonly layout = inject(LayoutService);
    private readonly document = inject(DOCUMENT);
    readonly formatCurrency = currency.format;

    readonly period = signal<CollectionComparisonPeriod>('monthly');
    readonly periods: { label: string; value: CollectionComparisonPeriod }[] = [
        { label: 'Monthly', value: 'monthly' },
        { label: 'Yearly', value: 'yearly' }
    ];
    readonly section = dashboardSection(
        period => this.dashboard.getCollectionComparison(period).pipe(map(records => this.toComparison(period, records))),
        toObservable(this.period).pipe(distinctUntilChanged())
    );

    readonly chartData = computed<ChartData<'bar', number[]> | null>(() => {
        const result = this.section.state();
        if (result.status !== 'ready' || !result.data.hasRecords) return null;
        this.layout.getPrimary();
        this.layout.isDarkTheme();
        const styles = this.document.defaultView?.getComputedStyle(this.document.documentElement);
        const primary = styles?.getPropertyValue('--primary-color').trim() || '#059669';
        const pendingColor = '#6366f1';
        const datasetStyle = { borderRadius: 5, maxBarThickness: 30 };
        return {
            labels: result.data.labels,
            datasets: [
                { ...datasetStyle, label: 'Received Amount', data: result.data.received, backgroundColor: primary, borderColor: primary },
                { ...datasetStyle, label: 'Pending Amount', data: result.data.pending, backgroundColor: pendingColor, borderColor: pendingColor }
            ]
        };
    });

    readonly chartOptions = computed<ChartOptions<'bar'>>(() => {
        const dark = this.layout.isDarkTheme();
        const color = dark ? '#e2e8f0' : '#334155';
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { position: 'bottom', labels: { color, usePointStyle: true, padding: 16 } },
                tooltip: { callbacks: { label: item => `${item.dataset.label}: ${currency.format(item.parsed.y ?? 0)}` } }
            },
            scales: {
                x: { stacked: true, border: { display: false }, grid: { display: false }, ticks: { color, autoSkip: true, maxRotation: 0 } },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    border: { display: false },
                    grid: { color: dark ? '#334155' : '#e2e8f0' },
                    ticks: { color, callback: value => axisCurrency.format(Number(value)) }
                }
            }
        };
    });

    private toComparison(period: CollectionComparisonPeriod, records: CollectionComparisonRecord[]) {
        const monthly = period === 'monthly';
        const comparison = monthly
            ? records
                .filter((row): row is CollectionComparisonRecord & { period_year: number; period_month: number } =>
                    row.period_year != null && row.period_month != null && row.period_month >= 1 && row.period_month <= 12)
                .sort((left, right) => left.period_year - right.period_year || left.period_month - right.period_month)
                .map(row => ({ row, label: row.period_label || monthLabel.format(new Date(Date.UTC(row.period_year, row.period_month - 1, 1))) }))
            : records
                .map(row => ({ row, label: row.period_label ?? String(row.period_year ?? '') }))
                .filter(({ label }) => label !== '')
                .sort((left, right) => left.label.localeCompare(right.label));
        const labels = comparison.map(({ label }) => label);
        const received = comparison.map(({ row }) => Number(row.received_amount));
        const pending = comparison.map(({ row }) => Number(row.pending_amount));

        return {
            labels, received, pending,
            hasRecords: comparison.length > 0,
            receivedTotal: received.reduce((total, amount) => total + amount, 0),
            pendingTotal: pending.reduce((total, amount) => total + amount, 0)
        };
    }
}
