import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

@Injectable({ providedIn: 'root' })
export class AlertMessageService {
    private readonly messages = inject(MessageService);
    private readonly reportedErrors = new WeakSet<object>();

    success(message: string, title = 'Success'): void {
        this.messages.add({ severity: 'success', summary: title, detail: message });
    }

    error(message: string, title = 'Error'): void {
        this.messages.add({ severity: 'error', summary: title, detail: message, life: 6000 });
    }

    reportError(cause: unknown, fallback?: string): void {
        if (cause && typeof cause === 'object') {
            if (this.reportedErrors.has(cause)) return;
            this.reportedErrors.add(cause);
        }
        this.error(this.errorDetail(cause, fallback));
    }

    private errorDetail(cause: unknown, fallback?: string): string {
        if (!(cause instanceof HttpErrorResponse)) return fallback || 'Unable to complete the request.';
        if (cause.status === 0) return 'Unable to reach the server. Check your connection and try again.';
        if (cause.status >= 500) return 'The server could not complete the request. Please try again.';

        const detail = typeof cause.error?.message === 'string' ? cause.error.message.trim() : '';
        if (detail) return detail;
        if (fallback) return fallback;
        switch (cause.status) {
            case 400: return 'Check your input and try again.';
            case 401: return 'Please sign in again.';
            case 403: return 'You do not have permission to perform this action.';
            case 404: return 'The requested resource was not found.';
            case 409: return 'This change conflicts with an existing record.';
            default: return 'Unable to complete the request.';
        }
    }

    warn(message: string, title = 'Warning'): void {
        this.messages.add({ severity: 'warn', summary: title, detail: message, life: 6000 });
    }

    info(message: string, title = 'Info'): void {
        this.messages.add({ severity: 'info', summary: title, detail: message });
    }
}
