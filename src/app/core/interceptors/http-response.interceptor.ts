
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AlertMessageService } from '../services/alert-message.service';
import { AuthService } from '../services/auth.service';
import { apiRequestPath } from './api-request-path';

export const httpResponseInterceptor: HttpInterceptorFn = (request, next) => {
    const path = apiRequestPath(request.url);

    // Ignore requests outside the configured API.
    if (path === null) {
        return next(request);
    }

    const auth = inject(AuthService);
    const alerts = inject(AlertMessageService);

    const isPost = request.method.toUpperCase() === 'POST';

    const isLogin = isPost && /^\/auth\/login\/?$/i.test(path);
    const isForgotPassword =
        isPost && /^\/auth\/forgot-password\/?$/i.test(path);
    const isResetPassword =
        isPost && /^\/auth\/reset-password\/?$/i.test(path);

    const isPublicAuthRequest =
        isLogin || isForgotPassword || isResetPassword;

    const requestToken = auth.token();

    return next(request).pipe(
        catchError((error: unknown) => {
            if (!(error instanceof HttpErrorResponse)) {
                return throwError(() => error);
            }

            // Log out only when a protected API returns 401.
            if (error.status === 401 && !isPublicAuthRequest) {
                auth.logoutOnUnauthorized(requestToken);
            }

            let fallback: string | undefined;

            // Login errors.
            if (isLogin) {
                if (error.status === 401) {
                    fallback = 'Invalid username or password.';
                } else if (error.status === 404) {
                    fallback = 'The sign-in service is unavailable.';
                }
            }

            // Forgot password errors.
            if (isForgotPassword && error.status === 401) {
                fallback = 'Unable to request a password reset.';
            }

            // Reset password errors.
            if (isResetPassword && error.status === 401) {
                fallback = 'Invalid or expired password reset link.';
            }

            // Network errors.
            if (error.status === 0) {
                fallback = 'Unable to connect to the server. Please try again.';
            }

            // Show an alert for every failed API request.
            alerts.reportError(error, fallback);

            return throwError(() => error);
        })
    );
};
