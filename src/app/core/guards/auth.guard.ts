import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, PRIMARY_OUTLET, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs';
import { PermissionService } from '../services/permission.service';

export const authGuard: CanActivateFn = () =>
    inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/login']);

export const permissionsGuard: CanActivateChildFn = (_, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const permissions = inject(PermissionService);
    // Use the final destination even when Angular checks an intermediate lazy route.
    const segments: string[] = [];
    const requiredActions: string[] = [];
    for (let route = state.root; route; ) {
        segments.push(...route.url.map(segment => segment.path));
        const action = route.routeConfig?.data?.['actionPermission'];
        if (typeof action === 'string') requiredActions.push(action);
        const child = route.children.find(candidate => candidate.outlet === PRIMARY_OUTLET);
        if (!child) break;
        route = child;
    }
    const path = `/${segments.join('/')}`;
    return auth.loadPermissions().pipe(map(loaded => {
        if (!loaded) return router.createUrlTree(['/login']);
        const permitted = permissions.hasMenuPermission(path)
            && requiredActions.every(code => permissions.hasActionPermission(code));
        return permitted || router.createUrlTree(['/notfound']);
    }));
};

export const guestGuard: CanActivateFn = () =>
    !inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/home/dashboard']);
