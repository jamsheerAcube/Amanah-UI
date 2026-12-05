import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { EMPTY, Observable, catchError, finalize, switchMap, tap } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import { FeeTypesService } from '../../services/fee-types.service';

@Component({
    selector: 'app-fee-types-form',
    imports: [ButtonModule, InputTextModule, ReactiveFormsModule, RouterLink, ToggleSwitchModule],
    templateUrl: './fee-types-form.component.html'
})
export class FeeTypesFormComponent {
    private readonly api = inject(FeeTypesService);
    private readonly alerts = inject(AlertMessageService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly fb = inject(FormBuilder);
    private id: number | null = null;

    readonly editing = this.route.snapshot.paramMap.has('id');
    readonly loading = signal(false);
    readonly saving = signal(false);
    readonly loadError = signal('');
    readonly formError = signal('');
    readonly form = this.fb.nonNullable.group({
        code: ['', [Validators.required, Validators.pattern(/\S/)]],
        name: ['', [Validators.required, Validators.pattern(/\S/)]],
        active: true
    });

    constructor() {
        this.route.paramMap
            .pipe(
                switchMap((params) => {
                    this.loadError.set('');
                    this.formError.set('');
                    this.form.reset();
                    const rawId = params.get('id');
                    if (rawId === null) {
                        this.id = null;
                        return EMPTY;
                    }

                    const id = Number(rawId);
                    if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(id) || id <= 0) {
                        this.loadError.set('Invalid fee type ID.');
                        return EMPTY;
                    }

                    this.id = id;
                    this.loading.set(true);
                    return this.api.getById(id).pipe(
                        tap((fee) => this.form.reset({ code: fee.code, name: fee.name, active: fee.status === 1 })),
                        catchError((error: Error) => {
                            const message = error.message || 'Failed to load fee type.';
                            this.loadError.set(message);
                            this.alerts.reportError(error, message);
                            return EMPTY;
                        }),
                        finalize(() => this.loading.set(false))
                    );
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe();
    }

    save(): void {
        if (this.loading() || this.saving() || this.loadError()) return;

        this.form.markAllAsTouched();
        this.formError.set('');
        if (this.form.invalid) return;

        const { code, name, active } = this.form.getRawValue();
        const payload = { code: code.trim(), name: name.trim(), status: active ? 1 : 0 };
        const id = this.id;
        const request: Observable<unknown> = id === null ? this.api.create(payload) : this.api.update(id, payload);
        this.saving.set(true);
        this.form.disable();
        request
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => {
                    this.saving.set(false);
                    this.form.enable();
                })
            )
            .subscribe({
                next: () => {
                    this.alerts.success(id === null ? 'Fee type created successfully.' : 'Fee type updated successfully.');
                    void this.router.navigate(['/home/fee-types']);
                },
                error: (error: Error) => {
                    const message = error.message || 'Failed to save fee type.';
                    this.formError.set(message);
                    this.alerts.reportError(error, message);
                }
            });
    }
}
