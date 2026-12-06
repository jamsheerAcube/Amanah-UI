import { Component, inject } from '@angular/core';
import { LayoutService } from '../service/layout.service';
import { AppMenuitem } from './app.menuitem';

@Component({
    selector: 'app-menu',
    imports: [AppMenuitem],
    template: `<ul class="layout-menu">
        <li app-menuitem [item]="model()" [root]="true"></li>
    </ul>`
})
export class AppMenu {
    readonly model = inject(LayoutService).sidebarMenu;
}
