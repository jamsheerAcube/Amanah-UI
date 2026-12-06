import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs';

export const authGuard: CanActivateFn = () =>
    inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/login']);

export const permissionsGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.loadPermissions().pipe(map(loaded => loaded || router.createUrlTree(['/login'])));
};

export const guestGuard: CanActivateFn = () =>
    !inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/home/dashboard']);
