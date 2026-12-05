import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { AuthService } from '@/app/core/services/auth.service';

@Component({
    selector: 'app-reset-password',
    imports: [ReactiveFormsModule, RouterLink, ButtonModule, PasswordModule],
    templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly auth = inject(AuthService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);

    readonly token = signal('');
    readonly loading = signal(false);
    readonly completed = signal(false);
    readonly form = inject(FormBuilder).nonNullable.group({
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required]
    }, {
        validators: (form) => form.get('newPassword')?.value === form.get('confirmPassword')?.value
            ? null : { passwordMismatch: true }
    });

    constructor() {
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
            this.token.set(params.get('token') ?? '');
        });
    }

    submit(): void {
        if (!this.token().trim() || this.loading() || this.completed()) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;

        const { newPassword, confirmPassword } = this.form.getRawValue();
        this.loading.set(true);
        this.form.disable();
        this.auth.resetPassword(this.token(), newPassword, confirmPassword).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.loading.set(false);
                if (!this.completed()) this.form.enable();
            })
        ).subscribe({
            next: (response) => {
                if (!response.success) {
                    this.alerts.error(response.message || 'Unable to reset your password. Please try again.');
                    return;
                }
                this.completed.set(true);
                this.alerts.success('Password reset successfully. You can now sign in.');
                void this.router.navigateByUrl('/login', { replaceUrl: true });
            },
            error: (error: unknown) => this.alerts.reportError(error, 'Unable to reset your password. Please try again.')
        });
    }
}
