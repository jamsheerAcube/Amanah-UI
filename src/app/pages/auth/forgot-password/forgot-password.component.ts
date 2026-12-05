import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { AuthService } from '@/app/core/services/auth.service';

@Component({
    selector: 'app-forgot-password',
    imports: [ReactiveFormsModule, RouterLink, ButtonModule, IconFieldModule, InputIconModule, InputTextModule],
    templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
    private readonly auth = inject(AuthService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);

    readonly loading = signal(false);
    readonly form = inject(FormBuilder).nonNullable.group({
        email: ['', [Validators.required, Validators.email]]
    });

    submit(): void {
        if (this.loading()) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;

        const { email } = this.form.getRawValue();
        this.loading.set(true);
        this.form.disable();
        this.auth.forgotPassword(email).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.form.enable();
                this.loading.set(false);
            })
        ).subscribe({
            next: () => {
                this.form.reset();
                this.alerts.success('If the email is registered, you’ll receive a password reset link.');
            },
            error: (error: unknown) => this.alerts.reportError(error, 'Unable to request a password reset. Please try again.')
        });
    }
}
