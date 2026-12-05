export interface User {
    id: number;
    name: string;
    username: string;
    email: string | null;
    is_active: 0 | 1;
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
    password?: string;
}

export interface CreateUserRequest extends UpdateUserRequest {
    password: string;
}
