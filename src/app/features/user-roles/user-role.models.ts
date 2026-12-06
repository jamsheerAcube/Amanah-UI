export interface UserRoleRequest {
    code: string;
    name: string;
    description: string | null;
    status: 'active' | 'inactive';
}

export interface UserRole extends UserRoleRequest {
    id: number;
}

export interface RoleApiResult {
    success: boolean;
    message?: string;
}

export interface RoleApiData<T> extends RoleApiResult {
    data: T;
}

export interface UserRolesPage extends RoleApiData<UserRole[]> {
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface RolePermissionNode {
    key: string;
    code: string;
    label: string;
    path?: string | null;
    menuType: 'menu' | 'action';
    icon: string | null;
    permitted: 0 | 1;
    items?: RolePermissionNode[];
}
