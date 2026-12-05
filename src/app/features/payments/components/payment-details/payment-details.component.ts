import { CurrencyPipe, DatePipe, DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AlertMessageService } from '../../../../core/services/alert-message.service';
import { PaymentDetails, PaymentsService } from '../../payments.service';

@Component({
    selector: 'app-payment-details',
    imports: [CurrencyPipe, DatePipe, RouterLink, ButtonModule],
    templateUrl: './payment-details.component.html',
    styleUrl: './payment-details.component.css'
})
export class PaymentDetailsComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly payments = inject(PaymentsService);
    private readonly document = inject(DOCUMENT);
    private readonly alerts = inject(AlertMessageService);
    private readonly invoice = viewChild<ElementRef<HTMLElement>>('invoice');
    readonly downloading = signal(false);

    readonly state = toSignal(this.route.paramMap.pipe(
        switchMap(params => {
            const id = params.get('id') ?? '';
            const paymentId = Number(id);
            if (!/^\d+$/.test(id) || !Number.isSafeInteger(paymentId) || paymentId < 1) {
                return of({ status: 'error' as const, message: 'Invalid payment ID.' });
            }

            return this.payments.getById(paymentId).pipe(
                map(details => details
                    ? { status: 'ready' as const, details }
                    : { status: 'error' as const, message: 'Payment not found.' }),
                catchError((error: unknown) => of({
                    status: 'error' as const,
                    message: error instanceof HttpErrorResponse && error.status === 404
                        ? 'Payment not found.'
                        : 'Could not load payment details.'
                })),
                startWith({ status: 'loading' as const })
            );
        })
    ), { initialValue: { status: 'loading' as const } });

    async downloadInvoice(): Promise<void> {
        const result = this.state();
        const invoice = this.invoice()?.nativeElement;
        if (result.status !== 'ready' || !invoice || this.downloading()) return;
        this.downloading.set(true);

        try {
            const { downloadPaymentInvoice } = await import('./payment-invoice');
            const number = this.invoiceNumber(result.details).replace(/[^\p{L}\p{N}_-]+/gu, '-');
            await downloadPaymentInvoice(invoice, `Invoice_${number}.pdf`);
            this.alerts.success('Invoice PDF download started.');
        } catch {
            this.alerts.error('Could not download the invoice. Please try again.');
        } finally {
            this.downloading.set(false);
        }
    }

    invoiceNumber(details: PaymentDetails): string {
        return details.invoiceNumber?.trim() || `PAY-${details.paymentId}`;
    }

    printInvoice(): void {
        if (this.invoice()) this.document.defaultView?.print();
    }
}
