import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiData, ApiResult, CalendarEvent, EventDetails, EventStatus } from './events.models';

interface EventRecord {
    id: number;
    title: string;
    description: string | null;
    category_id: number;
    start_date: string;
    end_date: string | null;
    start_time: string | null;
    end_time: string | null;
    location: string | null;
    status: EventStatus;
}

@Injectable({ providedIn: 'root' })
export class EventsService {
    private readonly http = inject(HttpClient);
    private readonly url = `${environment.apiBaseUrl}/events`;

    getAll() {
        return this.http.get<ApiData<EventRecord[]>>(this.url).pipe(map(({ data }) => data.map(event => this.toEvent(event))));
    }

    getById(id: number) {
        return this.http.get<ApiData<EventRecord>>(`${this.url}/${id}`).pipe(map(({ data }) => this.toEvent(data)));
    }

    create(event: EventDetails) {
        return this.http.post<ApiData<EventRecord>>(this.url, this.toRequest(event)).pipe(map(({ data }) => this.toEvent(data)));
    }

    update(id: number, event: EventDetails) {
        return this.http.put<ApiData<EventRecord>>(`${this.url}/${id}`, this.toRequest(event)).pipe(map(({ data }) => this.toEvent(data)));
    }

    delete(id: number) {
        return this.http.delete<ApiResult>(`${this.url}/${id}`);
    }

    private toEvent(event: EventRecord): CalendarEvent {
        return {
            id: event.id, title: event.title, description: event.description ?? '',
            categoryId: event.category_id, startDate: this.dateOnly(event.start_date),
            endDate: event.end_date ? this.dateOnly(event.end_date) : '',
            startTime: event.start_time?.slice(0, 5) ?? '', endTime: event.end_time?.slice(0, 5) ?? '',
            location: event.location ?? '', status: event.status
        };
    }

    private dateOnly(value: string): string {
        // MySQL DATE values may be serialized as local midnight with a UTC offset.
        if (value.length === 10 || value.includes('T00:00:00')) return value.slice(0, 10);
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return value.slice(0, 10);
        return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    }

    private toRequest(event: EventDetails): Omit<EventRecord, 'id'> {
        return {
            title: event.title, description: event.description || null, category_id: event.categoryId,
            start_date: event.startDate, end_date: event.endDate || null, start_time: event.startTime || null,
            end_time: event.endTime || null, location: event.location || null, status: event.status
        };
    }
}
