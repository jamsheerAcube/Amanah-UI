import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { RolePermissionNode } from '../../features/user-roles/user-role.models';
import { UserRoleService } from '../../features/user-roles/user-role.service';
import { AlertMessageService } from './alert-message.service';

export interface AuthUser {
    id: number | string;
    username: string;
    name?: string;
    email?: string | null;
}

export interface AuthSession {
    token: string;
    user: AuthUser;
}

export type LoginResponse = AuthSession | { data: AuthSession };

const sessionKey = 'amanah.auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);
    private readonly roles = inject(UserRoleService);
    private readonly alerts = inject(AlertMessageService);
    private readonly session = signal(this.restoreSession());
    private readonly permissions = signal<RolePermissionNode[]>([]);
    private permissionsRequest?: Observable<boolean>;
    private logoutStarted = false;

    readonly user = computed(() => this.session()?.user ?? null);
    readonly permissionTree = this.permissions.asReadonly();
    readonly actionPermissions = computed(() => permittedActions(this.permissionTree()));

    login(username: string, password: string): Observable<boolean> {
        return this.http.post<LoginResponse>(`${environment.apiBaseUrl}/auth/login`, { username, password }).pipe(
            tap((response) => {
                const session = response && 'data' in response ? response.data : response;
                if (!this.isSession(session)) {
                    throw new Error('Invalid sign-in response.');
                }
                try {
                    sessionStorage.setItem(sessionKey, JSON.stringify({ token: session.token, user: session.user }));
                } catch {
                    // The session is available in memory if browser storage is disabled.
                }
                this.resetPermissions();
                this.session.set(session);
                this.logoutStarted = false;
            }),
            switchMap(() => this.loadPermissions())
        );
    }

    loadPermissions(): Observable<boolean> {
        const session = this.session();
        if (!session) return of(false);

        return this.permissionsRequest ??= this.roles.getMyPermissions().pipe(
            map(response => {
                if (this.session() !== session) return false;
                if (!response.success || !Array.isArray(response.data)) {
                    throw new Error('Invalid user permissions response.');
                }
                this.permissions.set(response.data);
                return true;
            }),
            catchError(error => {
                if (this.session() === session) {
                    this.alerts.reportError(error, 'Could not load your menu permissions.');
                    this.clearSession();
                }
                return of(false);
            }),
            shareReplay(1)
        );
    }

    forgotPassword(email: string): Observable<unknown> {
        return this.http.post(`${environment.apiBaseUrl}/auth/forgot-password`, { email });
    }

    resetPassword(token: string, newPassword: string, confirmPassword: string): Observable<{ success: boolean; message?: string }> {
        return this.http.post<{ success: boolean; message?: string }>(`${environment.apiBaseUrl}/auth/reset-password`, { token, newPassword, confirmPassword });
    }

    token(): string | null {
        return this.session()?.token ?? null;
    }

    isAuthenticated(): boolean {
        return this.session() !== null;
    }

    logoutOnUnauthorized(requestToken: string | null): boolean {
        if (this.logoutStarted || requestToken !== this.token()) return false;
        void this.logout();
        return true;
    }

    logout(): Promise<boolean> {
        this.clearSession();
        return this.router.navigateByUrl('/login');
    }

    private clearSession(): void {
        this.logoutStarted = true;
        this.session.set(null);
        this.resetPermissions();
        try {
            sessionStorage.removeItem(sessionKey);
        } catch {
            // The in-memory session has already been cleared.
        }
        try {
            localStorage.removeItem(sessionKey);
        } catch {
            // Browser storage may be unavailable.
        }
    }

    private resetPermissions(): void {
        this.permissionsRequest = undefined;
        this.permissions.set([]);
    }

    private restoreSession(): AuthSession | null {
        try {
            const stored = sessionStorage.getItem(sessionKey);
            const session: unknown = stored ? JSON.parse(stored) : null;
            return this.isSession(session) ? session : null;
        } catch {
            return null;
        }
    }

    private isSession(value: unknown): value is AuthSession {
        if (!value || typeof value !== 'object' || !('token' in value) || !('user' in value)) return false;
        const { token, user } = value;
        return typeof token === 'string' && !!token.trim()
            && !!user && typeof user === 'object'
            && 'id' in user && (typeof user.id === 'number' || typeof user.id === 'string')
            && 'username' in user && typeof user.username === 'string';
    }
}

function permittedActions(nodes: readonly RolePermissionNode[]): RolePermissionNode[] {
    return nodes.flatMap(node => [
        ...(node.menuType === 'action' && node.permitted === 1 ? [node] : []),
        ...permittedActions(node.items ?? [])
    ]);
}
