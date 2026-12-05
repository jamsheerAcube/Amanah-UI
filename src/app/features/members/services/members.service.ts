import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateMemberRequest, EntityId, Member, MemberDetail, MembersPage, UpdateMemberRequest } from '../models/members.model';
import { environment } from '../../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class MembersService {
    private readonly http = inject(HttpClient);

    private readonly endpoint = `${environment.apiBaseUrl}/members`;

    getAll(page: number, pageSize: number, search = ''): Observable<MembersPage> {
        return this.http.get<MembersPage>(this.endpoint, { params: { search, page, pageSize } });
    }

    imageUrl(image: string | null): string | null {
        if (!image) return null;
        if (/^https?:\/\//i.test(image)) return image;
        if (!/[\/]/.test(image)) {
            image = '/uploads/members/' + encodeURIComponent(image);
        }
        const path = '/' + image.replace(/^\.?\/+/, '');
        return /^https?:\/\//i.test(this.endpoint) ? new URL(path, this.endpoint).href : path;
    }

    getById(id: EntityId): Observable<MemberDetail> {
        return this.http.get<MemberDetail>(`${this.endpoint}/${id}`);
    }

    create(request: CreateMemberRequest, image: File | null): Observable<Member> {
        return this.http.post<Member>(this.endpoint, this.buildFormData(request, image));
    }

    private buildFormData(request: CreateMemberRequest, image: File | null): FormData {
        const formData = new FormData();
        formData.append('name', request.name);
        formData.append('email', request.email ?? '');
        formData.append('phone', request.phone);
        formData.append('address', request.address ?? '');
        formData.append('isActive', String(request.isActive));
        formData.append('feeAssignments', JSON.stringify(request.feeAssignments));
        formData.append('image', image ?? '');
        formData.append('removeImage', String(request.removeImage ?? false));
        return formData;
    }

    update(id: EntityId, request: UpdateMemberRequest, image: File | null): Observable<Member> {
        return this.http.put<Member>(`${this.endpoint}/${id}`, this.buildFormData(request, image));
    }

    delete(id: EntityId): Observable<void> {
        return this.http.delete<void>(`${this.endpoint}/${id}`);
    }
}
