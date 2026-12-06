export interface User {
    id: number;
    name: string;
    username: string;
    email: string | null;
    is_active: 0 | 1;
    user_role_id: number | null;
    user_role_name?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
}

export interface UserResponse<T> {
    data: T;
    message?: string;
}

export interface UpdateUserRequest {
    name: string;
    username: string;
    email: string | null;
    isActive: boolean;
    user_role_id: number;
    password?: string;
}

export interface UsersPage extends UserResponse<User[]> {
    pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export interface CreateUserRequest extends UpdateUserRequest {
    password: string;
}
