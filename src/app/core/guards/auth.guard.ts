import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, PRIMARY_OUTLET, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { map } from 'rxjs';
import type { RolePermissionNode } from '../../features/user-roles/user-role.models';
import { normalizeMenuPath } from '../../features/user-roles/role-permission-path';

export const authGuard: CanActivateFn = () =>
    inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/login']);

export const permissionsGuard: CanActivateChildFn = (_, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    // Use the final destination even when Angular checks an intermediate lazy route.
    const segments: string[] = [];
    for (let route = state.root; route; ) {
        segments.push(...route.url.map(segment => segment.path));
        const child = route.children.find(candidate => candidate.outlet === PRIMARY_OUTLET);
        if (!child) break;
        route = child;
    }
    const path = `/${segments.join('/')}`;
    return auth.loadPermissions().pipe(map(loaded => {
        if (!loaded) return router.createUrlTree(['/login']);
        return isMenuPermitted(auth.permissionTree(), path) || router.createUrlTree(['/notfound']);
    }));
};

function isMenuPermitted(nodes: readonly RolePermissionNode[], destination: string): boolean {
    let bestLength = 0;
    let permitted = false;

    function visit(entries: readonly RolePermissionNode[]): void {
        for (const node of entries) {
            if (node.menuType !== 'menu') continue;
            const path = normalizeMenuPath(node.path);
            if (path && path !== '/home' && (destination === path || destination.startsWith(`${path}/`))) {
                if (path.length > bestLength) {
                    bestLength = path.length;
                    permitted = node.permitted === 1;
                } else if (path.length === bestLength && node.permitted !== 1) {
                    permitted = false;
                }
            }
            visit(node.items ?? []);
        }
    }

    visit(nodes);
    return permitted;
}

export const guestGuard: CanActivateFn = () =>
    !inject(AuthService).isAuthenticated() || inject(Router).createUrlTree(['/home/dashboard']);
