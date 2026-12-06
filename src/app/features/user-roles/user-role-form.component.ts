import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { UserRoleService } from './user-role.service';
import type { UserRoleRequest } from './user-role.models';

@Component({
    selector: 'app-user-role-form',
    imports: [ReactiveFormsModule, RouterLink, ButtonModule, InputTextModule, TextareaModule, ToggleSwitchModule],
    templateUrl: './user-role-form.component.html'
})
export class UserRoleFormComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly service = inject(UserRoleService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);

    private readonly routeId = this.route.snapshot.paramMap.get('id');
    readonly id = this.routeId === null ? null : Number(this.routeId);
    readonly viewing = this.route.snapshot.data['readonly'] === true;
    readonly heading = this.viewing ? 'View Role' : this.id === null ? 'Add Role' : 'Edit Role';
    readonly loadFailed = signal(false);
    readonly loading = signal(false);
    readonly saving = signal(false);
    readonly form = inject(FormBuilder).nonNullable.group({
        code: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(50)]],
        name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
        description: ['', Validators.maxLength(500)],
        active: true
    });

    constructor() {
        this.load();
    }

    load(): void {
        if (this.id === null || this.loading()) return;
        if (!Number.isSafeInteger(this.id) || this.id < 1) {
            this.loadFailed.set(true);
            this.alerts.error('Invalid role ID.');
            return;
        }
        this.loading.set(true);
        this.loadFailed.set(false);
        this.service.getById(this.id).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: ({ data }) => {
                this.form.reset({ code: data.code, name: data.name, description: data.description ?? '', active: data.status === 'active' });
                if (this.viewing) this.form.disable();
            },
            error: error => {
                this.loadFailed.set(true);
                this.alerts.reportError(error, 'Could not load the role.');
            }
        });
    }

    save(): void {
        if (this.viewing || this.loading() || this.saving() || this.loadFailed()) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;

        const { code, name, description, active } = this.form.getRawValue();
        const payload: UserRoleRequest = {
            code: code.trim().toUpperCase(), name: name.trim(), description: description.trim() || null,
            status: active ? 'active' : 'inactive'
        };
        const operation = this.id === null ? this.service.create(payload) : this.service.update(this.id, payload);
        this.saving.set(true);
        this.form.disable();
        operation.pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.saving.set(false);
                this.form.enable();
            })
        ).subscribe({
            next: response => {
                this.alerts.success(response.message ?? (this.id === null ? 'Role created.' : 'Role updated.'));
                void this.router.navigate(['/home/user-roles']);
            },
            error: error => this.alerts.reportError(error, 'Could not save the role.')
        });
    }
}
