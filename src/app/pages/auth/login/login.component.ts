import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { AuthService } from '@/app/core/services/auth.service';
import { ButtonModule } from 'primeng/button';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';

@Component({
    selector: 'app-login',
    imports: [ReactiveFormsModule, ButtonModule, RouterLink, IconFieldModule, InputIconModule, InputTextModule],
    templateUrl: './login.component.html',
    styleUrl: './login.component.css'
})
export class LoginComponent {
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);

    readonly loading = signal(false);
    readonly showPassword = signal(false);
    readonly form = inject(FormBuilder).nonNullable.group({
        username: ['', [Validators.required, Validators.pattern(/\S/)]],
        password: ['', Validators.required]
    });

    submit(): void {
        if (this.loading()) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;

        const { username, password } = this.form.getRawValue();
        this.loading.set(true);
        this.form.disable();

        this.auth.login(username.trim(), password).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => {
                this.loading.set(false);
                this.form.enable();
            })
        ).subscribe({
            next: loaded => {
                if (loaded) void this.router.navigateByUrl('/home/dashboard', { replaceUrl: true });
            },
            error: (error: unknown) => {
                const message = error instanceof HttpErrorResponse ? error.error?.message : undefined;
                this.alerts.reportError(error, typeof message === 'string' && message.trim() ? message : 'Unable to sign in. Please try again.');
            }
        });
    }
}
