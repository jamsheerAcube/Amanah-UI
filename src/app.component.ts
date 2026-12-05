import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ToastModule } from 'primeng/toast';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterModule, ToastModule],
    template: `<p-toast position="top-right" [life]="4000" [breakpoints]="{ '480px': { width: 'calc(100vw - 2rem)' } }" />
        <router-outlet></router-outlet>`
})
export class AppComponent {}
