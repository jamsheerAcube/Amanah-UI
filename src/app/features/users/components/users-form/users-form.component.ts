import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { UserRoleService } from '@/app/features/user-roles/user-role.service';
import type { UserRole } from '@/app/features/user-roles/user-role.models';
import { UpdateUserRequest, User } from '../../models/users.model';
import { UsersService } from '../../services/users.service';

@Component({
    selector: 'app-users-form',
    imports: [DatePipe, ReactiveFormsModule, RouterLink, ButtonModule, SelectModule],
    templateUrl: './users-form.component.html',
    styleUrl: './users-form.component.scss'
})
export class UsersFormComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly fb = inject(FormBuilder);
    private readonly api = inject(UsersService);
    private readonly roleApi = inject(UserRoleService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);

    readonly userId = this.route.snapshot.paramMap.get('id');
    readonly viewing = this.route.snapshot.data['readonly'] === true;
    readonly heading = this.viewing ? 'View User' : this.userId ? 'Edit User' : 'Add User';
    readonly user = signal<User | null>(null);
    readonly loading = signal(false);
    readonly loadFailed = signal(false);
    readonly saving = signal(false);
    readonly showPassword = signal(false);
    readonly showConfirmation = signal(false);
    readonly roles = signal<UserRole[]>([]);
    readonly rolesLoading = signal(false);
    readonly rolesFailed = signal(false);

    readonly form = this.fb.nonNullable.group({
        name: ['', [Validators.required, Validators.pattern(/\S/)]],
        username: ['', [Validators.required, Validators.pattern(/^\S+$/)]],
        email: ['', Validators.email],
        user_role_id: this.fb.control<number | null>(null, [
            Validators.required,
            control => control.value === null || this.roles().some(role => role.id === control.value) ? null : { inactiveRole: true }
        ]),
        password: ['', this.userId ? [] : Validators.required],
        confirmPassword: [''],
        isActive: true
    }, {
        validators: (group) => {
            const { password, confirmPassword } = group.getRawValue();
            return password === confirmPassword ? null : { passwordMismatch: true };
        }
    });

    constructor() {
        this.load();
        if (!this.viewing) this.loadRoles();
    }

    loadRoles(): void {
        if (this.rolesLoading()) return;
        this.rolesLoading.set(true);
        this.rolesFailed.set(false);
        this.roleApi.listActive().pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.rolesLoading.set(false))
        ).subscribe({
            next: roles => {
                this.roles.set(roles);
                this.form.controls.user_role_id.updateValueAndValidity();
            },
            error: error => {
                this.rolesFailed.set(true);
                this.alerts.reportError(error, 'Failed to load user roles.');
            }
        });
    }

    load(): void {
        if (!this.userId || this.loading()) return;
        this.loading.set(true);
        this.loadFailed.set(false);
        this.api.getById(this.userId).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: ({ data }) => {
                this.user.set(data);
                if (!this.viewing) {
                    this.form.reset({
                        name: data.name,
                        username: data.username,
                        email: data.email ?? '',
                        user_role_id: data.user_role_id ?? null,
                        password: '',
                        confirmPassword: '',
                        isActive: data.is_active === 1
                    });
                }
            },
            error: (error: unknown) => {
                this.loadFailed.set(true);
                this.alerts.reportError(error, 'Failed to load user.');
            }
        });
    }

    save(): void {
        if (this.viewing || this.saving() || this.rolesLoading() || this.rolesFailed() || (this.userId && !this.user())) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;

        const { name, username, email, password, isActive, user_role_id } = this.form.getRawValue();
        if (user_role_id === null) return;
        const data: UpdateUserRequest = { name: name.trim(), username: username.trim(), email: email.trim() || null, isActive, user_role_id };
        const operation = this.userId
            ? this.api.update(this.userId, password ? { ...data, password } : data)
            : this.api.create({ ...data, password });

        this.saving.set(true);
        this.form.disable();
        operation.pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.saving.set(false);
                this.form.enable();
            })
        ).subscribe({
            next: ({ message }) => {
                this.alerts.success(message ?? (this.userId ? 'User updated successfully.' : 'User created successfully.'));
                void this.router.navigate(['/home/users']);
            },
            error: (error: unknown) => {
                if (error instanceof HttpErrorResponse && error.status === 409) {
                    this.alerts.reportError(error, 'Username already exists.');
                } else {
                    this.alerts.reportError(error, this.userId ? 'Failed to update user.' : 'Failed to create user.');
                }
            }
        });
    }
}
