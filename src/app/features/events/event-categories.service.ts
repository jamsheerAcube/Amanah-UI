import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiData, ApiResult, EventCategory, EventCategoryRequest } from './events.models';

@Injectable({ providedIn: 'root' })
export class EventCategoriesService {
    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiBaseUrl}/event-categories`;

    getAll() {
        return this.http.get<ApiData<EventCategory[]>>(this.url).pipe(map(({ data }) => data));
    }

    getById(id: number) {
        return this.http.get<ApiData<EventCategory>>(`${this.url}/${id}`).pipe(map(({ data }) => data));
    }

    create(category: EventCategoryRequest) {
        return this.http.post<ApiData<EventCategory>>(this.url, category).pipe(map(({ data }) => data));
    }

    update(id: number, category: EventCategoryRequest) {
        return this.http.put<ApiData<EventCategory>>(`${this.url}/${id}`, category).pipe(map(({ data }) => data));
    }

    delete(id: number) {
        return this.http.delete<ApiResult>(`${this.url}/${id}`);
    }
}
