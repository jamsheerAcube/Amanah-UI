import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { apiRequestPath } from './api-request-path';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
    if (apiRequestPath(request.url) === null) return next(request);

    const token = inject(AuthService).token();
    return next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request);
};
