import { Injectable, effect, signal, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import type { MenuItem } from 'primeng/api';
import { filter, map } from 'rxjs';
import { AuthService } from '@/app/core/services/auth.service';
import type { RolePermissionNode } from '@/app/features/user-roles/user-role.models';

function menuRouterLink(value: string | null | undefined): string[] | undefined {
    const path = value?.trim();
    if (!path || !/^\/[\w-]+(?:\/[\w-]+)*\/?$/.test(path)) return undefined;
    const route = path.replace(/\/$/, '');
    return [route === '/home' || route.startsWith('/home/') ? route : `/home${route}`];
}

function sidebarItems(nodes: readonly RolePermissionNode[], parentPath = ''): MenuItem[] {
    const items: MenuItem[] = [];
    for (const node of nodes) {
        if (node.menuType !== 'menu') continue;

        const path = `${parentPath}/${encodeURIComponent(node.key)}/`;
        const children = sidebarItems(node.items ?? [], path);
        const routerLink = node.permitted === 1 ? menuRouterLink(node.path) : undefined;
        if (!routerLink && !children.length) continue;

        items.push({
            id: node.key,
            label: node.label,
            icon: node.icon ?? undefined,
            path,
            routerLink,
            items: children.length ? children : undefined
        });
    }
    return items;
}

function activeBranch(items: readonly MenuItem[], router: Router, parent: string | null = null): string | null {
    for (const item of items) {
        const branch = item.items?.length ? item['path'] : parent;
        if (item.routerLink && router.isActive(item.routerLink[0], {
            paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored'
        })) return branch;

        const nested = item.items && activeBranch(item.items, router, branch);
        if (nested) return nested;
    }
    return null;
}

export interface LayoutConfig {
    preset: string;
    primary: string;
    surface: string | undefined | null;
    darkTheme: boolean;
    menuMode: string;
}

interface LayoutState {
    staticMenuDesktopInactive: boolean;
    overlayMenuActive: boolean;
    configSidebarVisible: boolean;
    mobileMenuActive: boolean;
    menuHoverActive: boolean;
    activePath: string | null;
}

@Injectable({
    providedIn: 'root'
})
export class LayoutService {
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly currentUrl = toSignal(this.router.events.pipe(
        filter(event => event instanceof NavigationEnd),
        map(event => event.urlAfterRedirects)
    ), { initialValue: this.router.url });
    readonly sidebarMenu = computed<MenuItem>(() => ({ items: sidebarItems(this.auth.permissionTree()) }));

    layoutConfig = signal<LayoutConfig>({
        preset: 'Aura',
        primary: 'emerald',
        surface: null,
        darkTheme: false,
        menuMode: 'static'
    });

    layoutState = signal<LayoutState>({
        staticMenuDesktopInactive: false,
        overlayMenuActive: false,
        configSidebarVisible: false,
        mobileMenuActive: false,
        menuHoverActive: false,
        activePath: null
    });

    theme = computed(() => (this.layoutConfig().darkTheme ? 'light' : 'dark'));

    isSidebarActive = computed(() => this.layoutState().overlayMenuActive || this.layoutState().mobileMenuActive);

    isDarkTheme = computed(() => this.layoutConfig().darkTheme);

    getPrimary = computed(() => this.layoutConfig().primary);

    getSurface = computed(() => this.layoutConfig().surface);

    isOverlay = computed(() => this.layoutConfig().menuMode === 'overlay');

    transitionComplete = signal<boolean>(false);

    private initialized = false;

    constructor() {
        effect(() => {
            this.currentUrl();
            const activePath = activeBranch(this.sidebarMenu().items ?? [], this.router);
            this.layoutState.update(state => ({ ...state, activePath }));
        });

        effect(() => {
            const config = this.layoutConfig();

            if (!this.initialized || !config) {
                this.initialized = true;
                return;
            }

            this.handleDarkModeTransition(config);
        });
    }

    private handleDarkModeTransition(config: LayoutConfig): void {
        const supportsViewTransition = 'startViewTransition' in document;

        if (supportsViewTransition) {
            this.startViewTransition(config);
        } else {
            this.toggleDarkMode(config);
        }
    }

    private startViewTransition(config: LayoutConfig): void {
        document.startViewTransition(() => {
            this.toggleDarkMode(config);
        });
    }

    toggleDarkMode(config?: LayoutConfig): void {
        const _config = config || this.layoutConfig();
        if (_config.darkTheme) {
            document.documentElement.classList.add('app-dark');
        } else {
            document.documentElement.classList.remove('app-dark');
        }
    }

    onMenuToggle() {
        if (this.isOverlay()) {
            this.layoutState.update((prev) => ({ ...prev, overlayMenuActive: !this.layoutState().overlayMenuActive }));
        }

        if (this.isDesktop()) {
            this.layoutState.update((prev) => ({ ...prev, staticMenuDesktopInactive: !this.layoutState().staticMenuDesktopInactive }));
        } else {
            this.layoutState.update((prev) => ({ ...prev, mobileMenuActive: !this.layoutState().mobileMenuActive }));
        }
    }

    showConfigSidebar() {
        this.layoutState.update((prev) => ({ ...prev, configSidebarVisible: true }));
    }

    hideConfigSidebar() {
        this.layoutState.update((prev) => ({ ...prev, configSidebarVisible: false }));
    }

    isDesktop() {
        return window.innerWidth > 991;
    }

    isMobile() {
        return !this.isDesktop();
    }
}
