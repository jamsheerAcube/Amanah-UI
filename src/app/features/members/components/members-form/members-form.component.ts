import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { EMPTY, Subject, catchError, finalize, startWith, switchMap, timeout } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import type { FeeType } from '@/app/features/fee-types/models/fee-types.model';
import { FeeTypesService } from '@/app/features/fee-types/services/fee-types.service';
import { EntityId, MemberDetail, MemberFeeAssignment, MemberFeeAssignmentRequest, UpdateMemberRequest } from '../../models/members.model';
import { MembersService } from '../../services/members.service';

type AssignmentForm = FormGroup<{
    feeTypeId: FormControl<EntityId>;
    amount: FormControl<string>;
}>;

@Component({
    selector: 'app-members-form',
    imports: [CurrencyPipe, NgTemplateOutlet, RouterLink, ReactiveFormsModule, FormsModule, ButtonModule, CheckboxModule, ConfirmDialogModule, InputTextModule, TextareaModule, ToggleSwitchModule],
    providers: [ConfirmationService],
    templateUrl: './members-form.component.html',
    styleUrl: './members-form.component.scss'
})
export class MembersFormComponent implements OnInit, OnDestroy {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly fb = inject(FormBuilder);
    private readonly api = inject(MembersService);
    private readonly feeTypes = inject(FeeTypesService);
    private readonly alerts = inject(AlertMessageService);
    private readonly confirmation = inject(ConfirmationService);
    private readonly destroyRef = inject(DestroyRef);
    private selectedFile: File | null = null;
    private removedImage = false;
    private objectUrl: string | null = null;

    readonly mode = input<'page' | 'view'>('page');
    readonly editing = this.route.snapshot.paramMap.has('id');
    readonly memberLoading = signal(false);
    readonly memberLoadFailed = signal(false);
    readonly retryMember = new Subject<void>();
    private readonly loadedMember = signal<MemberDetail | null>(null);
    readonly member = input<MemberDetail | null>(null);
    readonly closed = output<void>();
    readonly saving = signal(false);
    readonly loadingFees = signal(false);
    readonly feeLoadFailed = signal(false);
    readonly options = signal<FeeType[]>([]);
    readonly displayedMember = computed(() => this.loadedMember() ?? this.member());
    readonly feeCards = computed(() => {
        const existing = this.displayedMember()?.feeAssignments ?? [];
        const cards = new Map<string, { feeTypeId: EntityId; feeTypeName: string; available: boolean }>();
        for (const fee of this.options()) {
            cards.set(String(fee.id), { feeTypeId: fee.id, feeTypeName: fee.name, available: fee.status === 1 });
        }
        for (const fee of existing) {
            const key = String(fee.feeTypeId);
            if (!cards.has(key)) {
                cards.set(key, { feeTypeId: fee.feeTypeId, feeTypeName: fee.feeTypeName, available: false });
            }
        }
        return [...cards.values()];
    });
    readonly preview = signal<string | null>(null);
    readonly imageName = signal('');
    readonly imageError = signal('');
    readonly assignments = this.fb.array<AssignmentForm>([]);
    readonly form = this.fb.nonNullable.group({
        name: ['', [Validators.required, Validators.pattern(/\S/)]],
        phone: ['', [Validators.required, Validators.pattern(/\S/)]],
        address: '',
        is_active: this.fb.nonNullable.control<0 | 1>(1),
        feeAssignments: this.assignments
    });

    ngOnInit(): void {
        if (this.mode() === 'view') {
            const member = this.member();
            if (member) this.populate(member);
            this.form.disable();
            return;
        }
        if (this.editing) {
            this.route.paramMap
                .pipe(
                    switchMap((params) =>
                        this.retryMember.pipe(
                            startWith(undefined),
                            switchMap(() => {
                                this.loadedMember.set(null);
                                this.memberLoadFailed.set(false);
                                this.memberLoading.set(true);
                                return this.api.getById(params.get('id')!).pipe(
                                    timeout(10000),
                                    catchError((error: unknown) => {
                                        this.memberLoadFailed.set(true);
                                        this.alerts.reportError(error, 'Failed to load member details.');
                                        return EMPTY;
                                    }),
                                    finalize(() => this.memberLoading.set(false))
                                );
                            })
                        )
                    ),
                    takeUntilDestroyed(this.destroyRef)
                )
                .subscribe((member) => {
                    this.loadedMember.set(member);
                    this.populate(member);
                });
        }
        this.loadFeeTypes();
    }

    close(): void {
        if (this.mode() === 'view') {
            this.closed.emit();
        } else {
            void this.router.navigate(['/home/members']);
        }
    }

    private populate(member: MemberDetail): void {
        this.revokePreview();
        this.selectedFile = null;
        this.removedImage = false;
        this.imageError.set('');
        this.preview.set(null);
        this.imageName.set('');
        this.assignments.clear();
        this.form.reset({ name: member.name, phone: member.phone ?? '', address: member.address ?? '', is_active: member.is_active });
        if (member.image) {
            this.preview.set(this.api.imageUrl(member.image));
            this.imageName.set(member.image.split('/').pop() ?? member.image);
        }
        if (this.mode() !== 'view') {
            for (const assignment of member.feeAssignments) {
                if (!this.assignmentFor(assignment.feeTypeId)) {
                    this.addAssignment(assignment.feeTypeId, assignment);
                }
            }
        }
    }

    ngOnDestroy(): void {
        this.revokePreview();
    }

    loadFeeTypes(): void {
        if (this.loadingFees()) return;
        this.loadingFees.set(true);
        this.feeLoadFailed.set(false);
        this.feeTypes
            .getAll()
            .pipe(
                timeout(10000),
                takeUntilDestroyed(this.destroyRef),
                finalize(() => this.loadingFees.set(false))
            )
            .subscribe({
                next: (types) => this.options.set(types),
                error: (error: unknown) => {
                    this.feeLoadFailed.set(true);
                    this.alerts.reportError(error, 'Failed to load fee types.');
                }
            });
    }

    assignmentFor(id: EntityId): AssignmentForm | undefined {
        return this.assignments.controls.find((row) => String(row.controls.feeTypeId.value) === String(id));
    }

    toggleFee(id: EntityId, selected: boolean): void {
        const row = this.assignmentFor(id);
        if (!selected && row) {
            this.assignments.removeAt(this.assignments.controls.indexOf(row));
        } else if (selected && !row) {
            this.addAssignment(id, this.previousAssignment(id));
        }
    }

    private previousAssignment(id: EntityId): MemberFeeAssignment | undefined {
        return this.loadedMember()?.feeAssignments.find((fee) => String(fee.feeTypeId) === String(id));
    }

    private addAssignment(feeTypeId: EntityId, existing?: MemberFeeAssignment): void {
        this.assignments.push(
            this.fb.group({
                feeTypeId: this.fb.nonNullable.control(feeTypeId),

                amount: this.fb.nonNullable.control(existing?.amount ?? '', [Validators.required, Validators.pattern(/^\d+(?:\.\d{1,2})?$/), Validators.min(0.01)])
            })
        );
    }

    selectImage(input: HTMLInputElement): void {
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        if (!/\.(jpe?g|png)$/i.test(file.name) || !['image/jpeg', 'image/png'].includes(file.type)) {
            this.imageError.set('Choose a JPG, JPEG or PNG image.');
            return;
        }
        if (!file.size || file.size > 2 * 1024 * 1024) {
            this.imageError.set('Choose an image between 1 byte and 2 MB.');
            return;
        }
        this.imageError.set('');
        this.revokePreview();
        this.selectedFile = file;
        this.removedImage = false;
        this.objectUrl = URL.createObjectURL(file);
        this.preview.set(this.objectUrl);
        this.imageName.set(file.name);
    }

    removeImage(): void {
        this.revokePreview();
        this.selectedFile = null;
        this.removedImage = true;
        this.preview.set(null);
        this.imageName.set('');
        this.imageError.set('');
    }

    submit(): void {
        if (this.mode() === 'view' || this.saving() || (this.editing && !this.loadedMember())) return;

        this.form.markAllAsTouched();
        if (this.form.invalid || this.imageError()) return;

        if (this.assignments.length === 0) {
            const action = this.editing ? 'Update' : 'Save';
            this.confirmation.confirm({
                header: 'No Fee Assignments',
                message: action + ' this member without any fee assignments?',
                icon: 'pi pi-exclamation-triangle',
                rejectButtonProps: { label: 'Cancel', severity: 'secondary', outlined: true },
                acceptButtonProps: { label: action + ' Without Fees' },
                defaultFocus: 'reject',
                accept: () => this.save()
            });
            return;
        }

        this.save();
    }

    private save(): void {
        if (this.saving() || this.form.invalid || this.imageError()) return;

        const value = this.form.getRawValue();
        const member = this.loadedMember();
        const assignments: MemberFeeAssignmentRequest[] = [];
        for (const row of value.feeAssignments) {
            const fee = this.feeCards().find((option) => String(option.feeTypeId) === String(row.feeTypeId));
            const amount = Number(row.amount);
            if (!fee || !Number.isFinite(amount) || amount <= 0) return;
            assignments.push({
                feeTypeId: fee.feeTypeId,
                feeTypeName: fee.feeTypeName,
                amount
            });
        }

        const request: UpdateMemberRequest = {
            name: value.name.trim(),
            email: member?.email ?? null,
            phone: value.phone.trim(),
            address: value.address.trim() || null,
            isActive: value.is_active === 1,
            feeAssignments: assignments,
            removeImage: this.removedImage
        };
        this.saving.set(true);
        this.form.disable();
        const operation = member ? this.api.update(member.id, request, this.selectedFile) : this.api.create(request, this.selectedFile);
        operation
            .pipe(
                takeUntilDestroyed(this.destroyRef),
                finalize(() => {
                    this.saving.set(false);
                    this.form.enable();
                })
            )
            .subscribe({
                next: () => {
                    this.alerts.success(member ? 'Member updated successfully.' : 'Member created successfully.');
                    this.close();
                },
                error: (error: unknown) => this.alerts.reportError(error, 'Failed to save member.')
            });
    }

    private revokePreview(): void {
        if (this.objectUrl) {
            URL.revokeObjectURL(this.objectUrl);
            this.objectUrl = null;
        }
    }
}
