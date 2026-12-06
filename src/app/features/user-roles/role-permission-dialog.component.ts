import { Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { TreeNode } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TreeModule } from 'primeng/tree';
import { finalize, map } from 'rxjs';
import { AlertMessageService } from '@/app/core/services/alert-message.service';
import type { RolePermissionNode, UserRole } from './user-role.models';
import { UserRoleService } from './user-role.service';

function flatten(nodes: readonly RolePermissionNode[]): RolePermissionNode[] {
    return nodes.flatMap(node => [node, ...flatten(node.items ?? [])]);
}

function findBranch(nodes: readonly RolePermissionNode[], key: string): RolePermissionNode[] {
    for (const node of nodes) {
        if (node.key === key) return [node];
        const branch = findBranch(node.items ?? [], key);
        if (branch.length) return [node, ...branch];
    }
    return [];
}

function treeState(node: RolePermissionNode, assigned: ReadonlySet<string>): { any: boolean; full: boolean } {
    const children = (node.items ?? []).map(child => treeState(child, assigned));
    return {
        any: assigned.has(node.key) || children.some(child => child.any),
        full: assigned.has(node.key) && children.every(child => child.full)
    };
}

function permissionIdsForSave(nodes: readonly RolePermissionNode[], assigned: ReadonlySet<string>): number[] {
    const ids = new Set<number>();

    function visit(node: RolePermissionNode): boolean {
        let include = assigned.has(node.key);
        for (const child of node.items ?? []) {
            if (visit(child)) include = true;
        }
        if (include) ids.add(Number(node.key));
        return include;
    }

    nodes.forEach(visit);
    return [...ids];
}

@Component({
    selector: 'app-role-permission-dialog',
    imports: [ButtonModule, DialogModule, InputTextModule, TreeModule],
    templateUrl: './role-permission-dialog.component.html',
    styleUrl: './role-permission-dialog.component.css'
})
export class RolePermissionDialogComponent implements OnInit {
    private readonly service = inject(UserRoleService);
    private readonly alerts = inject(AlertMessageService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly permissions = signal<RolePermissionNode[]>([]);
    private readonly assigned = signal<ReadonlySet<string>>(new Set());
    private readonly expanded = signal<ReadonlySet<string>>(new Set());
    private readonly allNodes = computed(() => flatten(this.permissions()));

    readonly role = input.required<UserRole>();
    readonly closed = output<void>();
    readonly loading = signal(false);
    readonly saving = signal(false);
    readonly loadFailed = signal(false);
    readonly search = signal('');
    readonly hasPermissions = computed(() => this.permissions().length > 0);
    readonly permissionIds = computed(() => [...new Set(this.allNodes()
        .filter(node => this.assigned().has(node.key))
        .map(node => Number(node.key)))]);
    readonly trackNode = (_: number, node: TreeNode<string>) => node.key;

    readonly tree = computed(() => {
        const query = this.search().trim().toLowerCase();
        const assigned = this.assigned();
        const expanded = this.expanded();
        const selection: TreeNode<string>[] = [];
        const project = (node: RolePermissionNode, ancestorMatches = false): TreeNode<string> | null => {
            const matches = ancestorMatches || node.label.toLowerCase().includes(query);
            const children = (node.items ?? []).map(child => project(child, matches)).filter(child => child !== null);
            if (!matches && !children.length) return null;

            const state = treeState(node, assigned);
            const displayNode: TreeNode<string> = {
                key: node.key,
                label: node.label,
                data: node.path ?? undefined,
                icon: node.icon ?? undefined,
                type: node.menuType,
                styleClass: node.menuType === 'action' ? 'permission-action' : undefined,
                children,
                expanded: children.length > 0 && expanded.has(node.key),
                partialSelected: state.any && !state.full
            };
            if (state.full) selection.push(displayNode);
            return displayNode;
        };
        const nodes = this.permissions().map(node => project(node)).filter(node => node !== null);
        return { nodes, selection };
    });

    ngOnInit(): void {
        this.load();
    }

    load(): void {
        if (this.loading() || this.saving()) return;
        this.loadFailed.set(false);
        this.loading.set(true);
        this.service.getPermissions(this.role().id).pipe(
            map(response => {
                if (!response.success || !Array.isArray(response.data)) throw new Error('Invalid permissions response');
                return response.data;
            }),
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.loading.set(false))
        ).subscribe({
            next: nodes => {
                this.permissions.set(nodes);
                this.assigned.set(new Set(flatten(nodes).filter(node => node.permitted === 1).map(node => node.key)));
            },
            error: error => {
                this.loadFailed.set(true);
                this.alerts.reportError(error, 'Could not load the role permissions.');
            }
        });
    }

    updateSearch(query: string): void {
        this.search.set(query);
        if (query.trim()) this.setAllExpanded(true);
    }

    setAllExpanded(expanded: boolean): void {
        this.expanded.set(new Set(expanded ? this.allNodes().filter(node => node.items?.length).map(node => node.key) : []));
    }

    setExpanded(key: string | undefined, expanded: boolean): void {
        if (key === undefined) return;
        const keys = new Set(this.expanded());
        if (expanded) keys.add(key);
        else keys.delete(key);
        this.expanded.set(keys);
    }

    selectAll(): void {
        this.assigned.set(new Set(this.allNodes().map(node => node.key)));
    }

    clearAll(): void {
        this.assigned.set(new Set());
    }

    toggleNode(key: string | undefined): void {
        if (key === undefined) return;
        const branch = findBranch(this.permissions(), key);
        const node = branch.pop();
        if (!node) return;

        // PrimeNG propagates within the visible tree. Apply the change to the complete API branch.
        const assigned = new Set(this.assigned());
        const select = !treeState(node, assigned).full;
        for (const descendant of flatten([node])) {
            if (select) assigned.add(descendant.key);
            else assigned.delete(descendant.key);
        }
        for (const ancestor of branch.reverse()) {
            if (ancestor.items?.every(child => treeState(child, assigned).full)) assigned.add(ancestor.key);
            else assigned.delete(ancestor.key);
        }
        this.assigned.set(assigned);
    }

    save(): void {
        if (this.loadFailed() || this.loading() || this.saving() || !this.hasPermissions()) return;
        this.saving.set(true);
        const permissionIds = permissionIdsForSave(this.permissions(), this.assigned());
        this.service.savePermissions(this.role().id, permissionIds).pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.saving.set(false))
        ).subscribe({
            next: response => {
                if (!response.success) {
                    this.alerts.error(response.message ?? 'Could not save permissions.');
                    return;
                }
                this.alerts.success(response.message ?? 'Role permissions saved.');
                this.saving.set(false);
                this.load();
            },
            error: error => this.alerts.reportError(error, 'Could not save permissions.')
        });
    }
}
