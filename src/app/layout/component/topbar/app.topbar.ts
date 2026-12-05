
import { Component, computed, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MenuItem } from 'primeng/api';
import { Menu, MenuModule } from 'primeng/menu';
import { StyleClassModule } from 'primeng/styleclass';
import { AppConfigurator } from '../app.configurator';
import { AuthService } from '@/app/core/services/auth.service';
import { LayoutService } from '@/app/layout/service/layout.service';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [
        CommonModule,
        MenuModule,
        StyleClassModule,
        AppConfigurator
    ],
    templateUrl: './app.topbar.html'
})
export class AppTopbar {

    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);

    private readonly accountMenu = viewChild<Menu>('accountMenu');

    readonly layoutService = inject(LayoutService);

    readonly displayName = computed(() => {
        const user = this.auth.user();
        return user?.name?.trim() || user?.username || '';
    });

    readonly initials = computed(() =>
        this.displayName()
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => Array.from(part)[0] ?? '')
            .join('')
            .toUpperCase()
    );

    private pendingAccountAction: (() => Promise<boolean>) | undefined;

    readonly accountItems: MenuItem[] = [
        {
            label: 'Profile',
            icon: 'pi pi-user',
            command: () => this.queueAccountAction(() => this.router.navigateByUrl('/home/profile'))
        },
        {
            label: 'Logout',
            icon: 'pi pi-sign-out',
            command: () => this.queueAccountAction(() => this.auth.logout())
        }
    ];

    toggleAccountMenu(event: Event): void {
        if (!this.pendingAccountAction) this.accountMenu()?.toggle(event);
    }

    runAccountAction(): void {
        const action = this.pendingAccountAction;
        this.pendingAccountAction = undefined;
        void action?.();
    }

    private queueAccountAction(action: () => Promise<boolean>): void {
        // PrimeNG closes the popup after the command returns, then emits onHide.
        if (this.accountMenu()?.visible) this.pendingAccountAction ??= action;
    }


    toggleDarkMode(): void {
        this.layoutService.layoutConfig.update((state) => ({
            ...state,
            darkTheme: !state.darkTheme
        }));
    }
}
