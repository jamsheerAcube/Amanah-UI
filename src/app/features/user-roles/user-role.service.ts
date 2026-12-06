import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, expand, map, reduce } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { RoleApiData, RoleApiResult, RolePermissionNode, UserRole, UserRoleRequest, UserRolesPage } from './user-role.models';

@Injectable({ providedIn: 'root' })
export class UserRoleService {
    private readonly http = inject(HttpClient);
    private readonly endpoint = `${environment.apiBaseUrl}/user-roles`;

    list(page: number, pageSize: number) {
        return this.http.get<UserRolesPage>(this.endpoint, { params: { page, pageSize } });
    }

    listActive() {
        const pageSize = 100;
        return this.list(1, pageSize).pipe(
            expand(({ pagination }) => pagination.page < pagination.totalPages ? this.list(pagination.page + 1, pageSize) : EMPTY),
            map(({ data }) => data.filter(role => role.status === 'active')),
            reduce((roles, page) => [...roles, ...page], [] as UserRole[])
        );
    }

    getById(id: number) {
        return this.http.get<RoleApiData<UserRole>>(`${this.endpoint}/${id}`);
    }

    create(role: UserRoleRequest) {
        return this.http.post<RoleApiData<UserRole>>(this.endpoint, role);
    }

    update(id: number, role: UserRoleRequest) {
        return this.http.put<RoleApiData<UserRole>>(`${this.endpoint}/${id}`, role);
    }

    delete(id: number) {
        return this.http.delete<RoleApiResult>(`${this.endpoint}/${id}`);
    }

    getPermissions(roleId: number) {
        return this.http.get<RoleApiData<RolePermissionNode[]>>(`${this.endpoint}/${roleId}/permissions`);
    }

    getMyPermissions() {
        return this.http.get<RoleApiData<RolePermissionNode[]>>(`${this.endpoint}/my-permissions`);
    }

    savePermissions(roleId: number, permissionIds: number[]) {
        return this.http.put<RoleApiResult>(`${this.endpoint}/${roleId}/permissions`, { permissionIds });
    }
}

