import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        @for (item of model; track item.label) {
            @if (!item.separator) {
                <li app-menuitem [item]="item" [root]="true"></li>
            } @else {
                <li></li>
            }
        }
    </ul> `,
})
export class AppMenu {
    readonly model: MenuItem[] = [
        {
            label: '',
            items: [
                { label: 'Dashboard', icon: 'pi pi-fw pi-home', routerLink: ['/home/dashboard'] },
                { label: 'Users', icon: 'pi pi-fw pi-user', routerLink: ['/home/users'] },
                { label: 'User Roles', icon: 'pi pi-fw pi-lock', routerLink: ['/home/user-roles'] },
                { label: 'Fee Types', icon: 'pi pi-fw pi-wallet', routerLink: ['/home/fee-types'] },
                { label: 'Members', icon: 'pi pi-fw pi-users', routerLink: ['/home/members'] },
                { label: 'Payments', icon: 'pi pi-fw pi-credit-card', routerLink: ['/home/payments'] },
                { label: 'Events', icon: 'pi pi-fw pi-calendar', routerLink: ['/home/events'] },

            ]
        }
    ];
}
