import { Component, input, output } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';

@Component({
    selector: 'app-dashboard-panel',
    imports: [ButtonModule, SkeletonModule],
    styleUrl: './dashboard-panel.component.css',
    template: `
        <section class="dashboard-panel h-full min-w-0 rounded-border p-4 sm:p-5" [attr.aria-label]="title()">
            <header class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-surface pb-3">
                <h5 style="margin-bottom:0px" class="m-0 text-lg font-semibold">{{ title() }}</h5>
                <ng-content select="[dashboard-controls]" />
            </header>
            @switch (status()) {
                @case ('loading') {
                    <div role="status" aria-label="Loading" class="grid gap-2">
                        <p-skeleton height="1.25rem" />
                        <p-skeleton height="3rem" />
                    </div>
                }
                @case ('error') {
                    <div class="flex flex-wrap items-center gap-2" role="alert">
                        <span class="text-muted-color">Could not load this section.</span>
                        <p-button label="Retry" size="small" [text]="true" (onClick)="retry.emit()" />
                    </div>
                }
                @default {
                    <ng-content />
                }
            }
        </section>
    `
})
export class DashboardPanelComponent {
    readonly title = input.required<string>();
    readonly status = input.required<'loading' | 'ready' | 'error'>();
    readonly retry = output<void>();
}
