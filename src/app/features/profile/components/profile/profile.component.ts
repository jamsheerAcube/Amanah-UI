import { Component, inject } from '@angular/core';
import { AuthService } from '@/app/core/services/auth.service';

@Component({
    selector: 'app-profile',
    template: `
        <section class="card" aria-labelledby="profile-heading">
            <h3 id="profile-heading" class="m-0 mb-5 text-xl font-semibold">Profile</h3>
            @if (user(); as account) {
                <dl class="m-0 grid max-w-lg gap-4">
                    <div class="border-b border-surface pb-3">
                        <dt class="text-sm text-muted-color">Name</dt>
                        <dd class="m-0 mt-1 font-medium wrap-anywhere">{{ account.name?.trim() || account.username }}</dd>
                    </div>
                    <div class="border-b border-surface pb-3">
                        <dt class="text-sm text-muted-color">Username</dt>
                        <dd class="m-0 mt-1 font-medium wrap-anywhere">{{ account.username }}</dd>
                    </div>
                    @if (account.email) {
                        <div>
                            <dt class="text-sm text-muted-color">Email</dt>
                            <dd class="m-0 mt-1 font-medium wrap-anywhere">{{ account.email }}</dd>
                        </div>
                    }
                </dl>
            }
        </section>
    `
})
export class ProfileComponent {
    readonly user = inject(AuthService).user;
}
