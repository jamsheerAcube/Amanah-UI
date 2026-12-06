import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { CreateUserRequest, UpdateUserRequest, User, UserResponse, UsersPage } from '../models/users.model';

@Injectable({ providedIn: 'root' })
export class UsersService {
    private readonly http = inject(HttpClient);
    private readonly endpoint = `${environment.apiBaseUrl}/users`;

    getAll() {
        return this.http.get<UserResponse<User[]>>(this.endpoint);
    }

    getPage(page: number, pageSize: number) {
        return this.http.get<UsersPage>(this.endpoint, { params: { page, pageSize } });
    }

    getById(id: string) {
        return this.http.get<UserResponse<User>>(`${this.endpoint}/${id}`);
    }

    create(data: CreateUserRequest) {
        return this.http.post<UserResponse<User>>(this.endpoint, data);
    }

    update(id: string, data: UpdateUserRequest) {
        return this.http.put<UserResponse<User>>(`${this.endpoint}/${id}`, data);
    }

    delete(id: number) {
        return this.http.delete<{ message: string }>(`${this.endpoint}/${id}`);
    }
}
