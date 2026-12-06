import { Injectable, signal } from '@angular/core';
import type { RolePermissionNode } from '../../features/user-roles/user-role.models';
import { normalizeMenuPath } from '../../features/user-roles/role-permission-path';

@Injectable({ providedIn: 'root' })
export class PermissionService {
    private readonly permissions = signal<readonly RolePermissionNode[]>([]);
    readonly permissionTree = this.permissions.asReadonly();

    setPermissions(nodes: readonly RolePermissionNode[]): void {
        this.permissions.set(nodes);
    }

    hasActionPermission(code: string): boolean {
        if (!code) return false;

        const includesAction = (nodes: readonly RolePermissionNode[]): boolean => nodes.some(node =>
            (node.menuType === 'action' && node.permitted === 1 && node.code === code)
            || includesAction(node.items ?? [])
        );

        return includesAction(this.permissionTree());
    }

    hasMenuPermission(destination: string): boolean {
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
        visit(this.permissionTree());
        return permitted;
    }
}
